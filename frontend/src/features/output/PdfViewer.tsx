import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import { acquirePdf } from './pdfCache'
import {
  createPageTransition,
  paintPage,
  type PageTransition,
} from './pageTransition'
import './output.css'

export interface PdfViewerProps {
  src: string
  /** 1-based, controlled. */
  page?: number
  defaultPage?: number
  onPageChange?: (page: number) => void
  onLoad?: (info: { numPages: number }) => void
  onError?: (error: Error) => void
  fit?: 'contain' | 'width'
  background?: 'light' | 'transparent'
  controls?: boolean
  ariaLabel?: string
  /** Reports a click on the page in PDF points from its top-left corner. */
  onPageClick?: (point: { page: number; x: number; y: number }) => void
  clickHint?: string
  /**
   * Position of `src` in the deck. Setting it crossfades between pages and
   * documents and keeps the old page visible until the new one is ready.
   */
  transitionOrder?: number
}

const clamp = (n: number, max: number) => Math.min(Math.max(n, 1), max)

export default function PdfViewer({
  src,
  page,
  defaultPage = 1,
  onPageChange,
  onLoad,
  onError,
  fit = 'contain',
  background = 'light',
  controls = true,
  ariaLabel = 'Slide PDF page',
  onPageClick,
  clickHint,
  transitionOrder,
}: PdfViewerProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const transition = useRef<PageTransition | null>(null)
  const [painted, setPainted] = useState(false)
  const animated = transitionOrder !== undefined
  /** The page currently drawn and its size in PDF points. */
  const drawn = useRef({ page: 1, width: 0, height: 0 })
  const [loaded, setLoaded] = useState<{
    src: string
    doc?: PDFDocumentProxy
    error?: Error
  } | null>(null)
  const [renderError, setRenderError] = useState<{
    key: string
    error: Error
  } | null>(null)
  const [inner, setInner] = useState(defaultPage)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const cb = useRef({ onLoad, onError })
  useEffect(() => {
    cb.current = { onLoad, onError }
  })

  const doc = loaded?.src === src ? (loaded.doc ?? null) : null
  const requested = page ?? inner
  const numPages = doc?.numPages ?? 0
  const current = numPages ? clamp(requested, numPages) : requested
  const renderKey = `${src}#${current}`
  const error =
    (loaded?.src === src ? loaded.error : undefined) ??
    (renderError?.key === renderKey ? renderError.error : undefined) ??
    null

  useEffect(() => {
    let live = true
    const lease = acquirePdf(src)
    lease.promise.then(
      (d) => {
        if (!live) return
        setLoaded({ src, doc: d })
        cb.current.onLoad?.({ numPages: d.numPages })
      },
      (e: unknown) => {
        if (!live) return
        const err = e instanceof Error ? e : new Error(String(e))
        setLoaded({ src, error: err })
        cb.current.onError?.(err)
      },
    )
    return () => {
      live = false
      lease.release()
    }
  }, [src])

  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const r = entry.contentRect
      setSize({ w: Math.floor(r.width), h: Math.floor(r.height) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const hidden = size.w < 8 || size.h < 8
    const shown = transition.current?.painted
    if (hidden && shown && (shown.src !== src || shown.page !== current)) {
      // The page changed during blackout; do not show the old one afterwards.
      transition.current?.stop()
      transition.current = null
      setPainted(false)
    }
    if (!doc || !canvas || hidden) return
    let live = true
    let task: RenderTask | null = null
    const fail = (message: string, cause: unknown) => {
      const err = new Error(message, { cause })
      transition.current?.stop()
      transition.current = null
      setPainted(false)
      setRenderError({ key: renderKey, error: err })
      cb.current.onError?.(err)
    }
    doc.getPage(current).then(
      (pdfPage) => {
        if (!live) {
          pdfPage.cleanup()
          return
        }
        const base = pdfPage.getViewport({ scale: 1 })
        const scale =
          fit === 'width'
            ? size.w / base.width
            : Math.min(size.w / base.width, size.h / base.height)
        const viewport = pdfPage.getViewport({ scale })
        const dpr = window.devicePixelRatio || 1
        const target =
          transitionOrder === undefined
            ? canvas
            : document.createElement('canvas')
        target.width = Math.floor(viewport.width * dpr)
        target.height = Math.floor(viewport.height * dpr)
        target.style.width = `${Math.floor(viewport.width)}px`
        target.style.height = `${Math.floor(viewport.height)}px`
        const markDrawn = () => {
          drawn.current = {
            page: current,
            width: base.width,
            height: base.height,
          }
        }
        if (target === canvas) markDrawn()
        task = pdfPage.render({
          canvas: target,
          viewport,
          transform: dpr === 1 ? undefined : [dpr, 0, 0, dpr, 0, 0],
        })
        task.promise.then(
          () => {
            pdfPage.cleanup()
            if (!live || transitionOrder === undefined) return
            markDrawn()
            transition.current ??= createPageTransition(canvas)
            paintPage(transition.current, target, {
              src,
              order: transitionOrder,
              page: current,
            })
            setPainted(true)
          },
          (e: unknown) => {
            pdfPage.cleanup()
            const name = (e as { name?: string } | null)?.name
            if (!live || name === 'RenderingCancelledException') return
            fail(`Failed to render page ${current}`, e)
          },
        )
      },
      (e: unknown) => {
        if (!live) return
        fail(`Could not read page ${current}`, e)
      },
    )
    return () => {
      live = false
      task?.cancel()
    }
  }, [doc, current, size, fit, renderKey, src, transitionOrder])

  useEffect(() => () => transition.current?.stop(), [])

  const go = (next: number) => {
    if (!numPages) return
    const p = clamp(next, numPages)
    if (page === undefined) setInner(p)
    if (p !== current) onPageChange?.(p)
  }

  return (
    <div className="pdf-frame">
      <div
        ref={boxRef}
        className="pdf-box"
        data-fit={fit}
        data-background={background}
      >
        {error ? (
          <div role="alert" className="pdf-error">
            {error.message}
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={`${ariaLabel} ${current}${numPages ? ` of ${numPages}` : ''}`}
            className="pdf-page"
            style={{
              visibility: (animated ? painted : doc) ? 'visible' : 'hidden',
              cursor: onPageClick ? 'pointer' : undefined,
            }}
            title={clickHint}
            onClick={
              onPageClick &&
              ((event) => {
                const { page, width, height } = drawn.current
                const box = event.currentTarget.getBoundingClientRect()
                if (!doc || !box.width || !box.height || !width) return
                onPageClick({
                  page,
                  x: ((event.clientX - box.left) / box.width) * width,
                  y: ((event.clientY - box.top) / box.height) * height,
                })
              })
            }
          />
        )}
        {(animated ? !painted : !doc) && !error ? (
          <span role="status" className="pdf-loading output-skeleton">
            Loading PDF…
          </span>
        ) : null}
      </div>
      {controls && numPages > 0 ? (
        <div className="pdf-nav">
          <button
            type="button"
            onClick={() => go(current - 1)}
            disabled={current <= 1}
            aria-label="Previous page"
            title="Previous page"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <span aria-live="polite">
            Page {current} / {numPages}
          </span>
          <button
            type="button"
            onClick={() => go(current + 1)}
            disabled={current >= numPages}
            aria-label="Next page"
            title="Next page"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  )
}
