import { cloneElement, useEffect, useRef, type ReactElement, type ReactNode } from 'react'

/** Spotlight circle size (px) when fully open, and how smoothly it follows / opens. */
const RADIUS = 75
const FOLLOW = 0.18
const GROW = 0.14

/**
 * Round "spotlight" that follows the mouse over a heading: inside the circle the
 * heading shows white letters on brand red; outside, it is unchanged.
 *
 * How: an exact copy of the heading (same classes, so same size and wrapping) sits
 * over the original on a red background, and is clipped to a circle at the mouse
 * position. The copy is aria-hidden and not a heading element, so the page still
 * has one real heading. The circle grows in on enter and shrinks away on leave.
 *
 * Mouse only (touch is unchanged). `data-cursor-hide` hides the site's bracket
 * cursor while over the heading, so only the round spotlight shows.
 */
function TextSpotlight({
  children,
  tone = 'red',
}: {
  children: ReactElement<{ className?: string; children?: ReactNode }>
  /** Circle colour: red (default) — or dark, for headings that already sit on red */
  tone?: 'red' | 'dark'
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const layerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const layer = layerRef.current
    if (!wrap || !layer) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

    let x = 0
    let y = 0
    let tx = 0
    let ty = 0
    let r = 0
    let tr = 0
    let frame = 0

    const render = () => {
      x += (tx - x) * FOLLOW
      y += (ty - y) * FOLLOW
      r += (tr - r) * GROW
      layer.style.clipPath = `circle(${r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`
      const settled = Math.abs(tx - x) < 0.3 && Math.abs(ty - y) < 0.3 && Math.abs(tr - r) < 0.3
      frame = settled ? 0 : requestAnimationFrame(render)
    }
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(render)
    }

    const toLocal = (e: PointerEvent) => {
      const b = wrap.getBoundingClientRect()
      return [e.clientX - b.left, e.clientY - b.top] as const
    }
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      ;[tx, ty] = toLocal(e)
      if (r < 1) [x, y] = [tx, ty] // start growing right under the pointer
      tr = RADIUS
      kick()
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      ;[tx, ty] = toLocal(e)
      tr = RADIUS
      kick()
    }
    const onLeave = () => {
      tr = 0
      kick()
    }

    wrap.addEventListener('pointerenter', onEnter)
    wrap.addEventListener('pointermove', onMove)
    wrap.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(frame)
      wrap.removeEventListener('pointerenter', onEnter)
      wrap.removeEventListener('pointermove', onMove)
      wrap.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  const { className = '', children: content } = children.props
  // The heading's top/bottom margins move onto this wrapper, so the heading and its
  // copy both sit flush at the wrapper's top — identical positions wherever the heading
  // is placed. (Leaving them on the heading broke alignment inside flex columns, where
  // margins stay inside the wrapper instead of collapsing through it.) Side margins
  // (e.g. mx-auto centring) stay on the heading and its copy.
  const isVerticalMargin = (c: string) => /(^|:)-?m[tby]?-/.test(c)
  const tokens = className.split(/\s+/).filter(Boolean)
  const wrapMargins = tokens.filter(isVerticalMargin).join(' ')
  const copyClass = tokens.filter((c) => !isVerticalMargin(c)).join(' ')

  return (
    <div ref={wrapRef} className={`relative ${wrapMargins}`} data-cursor-hide>
      {cloneElement(children, { className: copyClass })}
      {/* The copy shown inside the circle: same classes → same size and wrapping;
          every letter forced to white (incl. the red "the"); on a red background */}
      <div
        ref={layerRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 select-none ${tone === 'dark' ? 'bg-ink' : 'brand-gradient'}`}
        style={{ clipPath: 'circle(0px at 0px 0px)' }}
      >
        <div className={`${copyClass} text-paper! [&_*]:text-paper!`}>{content}</div>
      </div>
    </div>
  )
}

export default TextSpotlight
