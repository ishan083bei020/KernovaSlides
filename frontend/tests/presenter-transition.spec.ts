import { expect, test, type Page } from '@playwright/test'

/** Three pages; page n shows the first n of three black boxes. */
function stepsPdf() {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 5 0 R 7 0 R] /Count 3 >>',
  ]
  for (const n of [1, 2, 3]) {
    const boxes = [200, 120, 40]
      .slice(0, n)
      .map((y) => `40 ${y} 400 50 re f\n`)
      .join('')
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 480 270] /Contents ${objects.length + 2} 0 R >>`,
      `<< /Length ${boxes.length} >>\nstream\n${boxes}endstream`,
    )
  }
  let pdf = '%PDF-1.4\n'
  const offsets = objects.map((object, i) => {
    const offset = pdf.length
    pdf += `${i + 1} 0 obj\n${object}\nendobj\n`
    return `${String(offset).padStart(10, '0')} 00000 n \n`
  })
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.join('')}`
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(pdf)
}

/** Records page fades; with `freeze` they stop halfway. */
async function present(page: Page, freeze = false) {
  const body = stepsPdf()
  await page
    .context()
    .route('**/mock-slide.pdf*', (route) =>
      new URL(route.request().url()).searchParams.has('import')
        ? route.fallback()
        : route.fulfill({ body, contentType: 'application/pdf' }),
    )
  await page.addInitScript((freeze) => {
    const fades: unknown[] = []
    Object.assign(window, { fades })
    const animate = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options)
      if (this.classList.contains('pdf-page-old')) {
        const { duration } = options as KeyframeAnimationOptions
        fades.push(duration)
        if (freeze) {
          animation.pause()
          animation.currentTime = Number(duration) / 2
        }
      }
      return animation
    }
  }, freeze)
  await page.goto('/workspace')
  await page.getByRole('button', { name: 'Present', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Start in fullscreen' }).uncheck()
  await page.getByRole('button', { name: /start presentation/i }).click()
  await expect(page.locator('.pdf-page')).toHaveAttribute('data-page', '1')
  await expect(page.getByText('Page 1 / 3', { exact: true })).toBeVisible()
}

const fades = (page: Page) =>
  page.evaluate(() => (window as unknown as { fades: number[] }).fades)

/** Brightness at the centre of each box, as the old and new page composite. */
const boxes = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('.pdf-page')!
    const old = document.querySelector<HTMLCanvasElement>('.pdf-page-old')
    const opacity = old ? Number(getComputedStyle(old).opacity) : 0
    return [45, 125, 205].map((y) => {
      const red = (c: HTMLCanvasElement) =>
        c
          .getContext('2d')!
          .getImageData(c.width / 2, (y / 270) * c.height, 1, 1).data[0]
      return Math.round(
        red(canvas) * (1 - opacity) + (old ? red(old) * opacity : 0),
      )
    })
  })

test('fades in only the newly revealed box', async ({ page }) => {
  await present(page, true)
  expect(await boxes(page)).toEqual([0, 255, 255])
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.pdf-page-old')).toHaveCount(1)
  const [first, second, third] = await boxes(page)
  expect(first).toBe(0)
  expect(second).toBeGreaterThan(20)
  expect(second).toBeLessThan(235)
  expect(third).toBe(255)
})

test('lands on the right page after rapid navigation in both windows', async ({
  page,
}) => {
  await present(page)
  const [monitor] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByRole('button', { name: 'Presenter view', exact: true }).click(),
  ])
  const current = monitor.locator('.pdf-page').first()
  await expect(current).toHaveAttribute('data-page', '1')
  await page.bringToFront()
  await page.evaluate(() => {
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowRight'])
      window.dispatchEvent(new KeyboardEvent('keydown', { key }))
  })
  await expect(page.locator('.pdf-page')).toHaveAttribute('data-page', '3')
  await expect(page.locator('.pdf-page-old')).toHaveCount(0)
  expect(await boxes(page)).toEqual([0, 0, 0])

  const before = (await fades(page)).length
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('.pdf-page')).toHaveAttribute('data-page', '2')
  expect((await fades(page)).slice(before)).toEqual([100])
  await expect(page.locator('.pdf-page-old')).toHaveCount(0)
  expect(await boxes(page)).toEqual([0, 0, 255])
  await monitor.bringToFront()
  await expect(current).toHaveAttribute('data-page', '2')
})

test('changes pages instantly with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await present(page)
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.pdf-page')).toHaveAttribute('data-page', '2')
  expect(await fades(page)).toEqual([])
  expect(await boxes(page)).toEqual([0, 0, 255])
})
