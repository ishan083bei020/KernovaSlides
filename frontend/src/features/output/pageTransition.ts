const REVEAL_MS = 300
const SLIDE_MS = 200
const BACK_MS = 100

interface PaintedPage {
  src: string
  /** Position of the document in the deck. */
  order: number
  page: number
}

export interface PageTransition {
  canvas: HTMLCanvasElement
  painted: PaintedPage | null
  overlay: HTMLCanvasElement | null
  stop: () => void
}

export function createPageTransition(
  canvas: HTMLCanvasElement,
): PageTransition {
  const transition: PageTransition = {
    canvas,
    painted: null,
    overlay: null,
    stop() {
      transition.overlay?.remove()
      transition.overlay = null
    },
  }
  return transition
}

function duration(from: PaintedPage | null, to: PaintedPage) {
  if (!from || (from.src === to.src && from.page === to.page)) return 0
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 0
  if (from.src === to.src) return to.page > from.page ? REVEAL_MS : BACK_MS
  return to.order > from.order ? SLIDE_MS : BACK_MS
}

/** Copies what is on screen now, including a fade that is still running. */
function snapshot({ canvas, overlay }: PageTransition) {
  const copy = document.createElement('canvas')
  copy.width = canvas.width
  copy.height = canvas.height
  copy.className = 'pdf-page-old'
  copy.setAttribute('aria-hidden', 'true')
  copy.style.left = `${canvas.offsetLeft}px`
  copy.style.top = `${canvas.offsetTop}px`
  copy.style.width = canvas.style.width
  copy.style.height = canvas.style.height
  const context = copy.getContext('2d')
  context?.drawImage(canvas, 0, 0)
  if (context && overlay) {
    context.globalAlpha = Number(getComputedStyle(overlay).opacity)
    context.drawImage(overlay, 0, 0, copy.width, copy.height)
  }
  return copy
}

/**
 * Shows a fully rendered page. The old page fades out above the new one, which
 * is opaque from the start, so content on both pages never changes brightness.
 */
export function paintPage(
  transition: PageTransition,
  rendered: HTMLCanvasElement,
  next: PaintedPage,
) {
  const { canvas } = transition
  const ms = duration(transition.painted, next)
  const old = ms > 0 ? snapshot(transition) : null
  transition.stop()
  canvas.width = rendered.width
  canvas.height = rendered.height
  canvas.style.width = rendered.style.width
  canvas.style.height = rendered.style.height
  canvas.getContext('2d')?.drawImage(rendered, 0, 0)
  canvas.dataset.page = String(next.page)
  transition.painted = next
  if (!old || typeof old.animate !== 'function') return
  canvas.after(old)
  transition.overlay = old
  old.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: ms,
    easing: 'ease-out',
    fill: 'forwards',
  }).onfinish = () => {
    if (transition.overlay === old) transition.stop()
  }
}
