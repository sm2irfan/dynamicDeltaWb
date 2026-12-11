import { useEffect, useLayoutEffect, useRef, useState } from 'react'

/**
 * Decorative "MEP pipe" loop that draws itself as its section scrolls into
 * view — routed AROUND the section's content, through the empty margins only,
 * so it never crosses any text:
 *
 *   variant "a":     in along the top margin → down the left side → across the
 *                    bottom → up the right side → out along the top
 *   variant "b":     the mirror image (in from the bottom right)
 *   variant "snake": threads BETWEEN two side-by-side columns — down the left side,
 *                    under the left column, up the gap between the columns, over the
 *                    right column, down the right side and out at the bottom. Mark the
 *                    columns' parent with data-pipe-grid.
 *
 * The route is measured live from the section and its content box, so it fits
 * every screen size. A thinner dashed return line runs alongside on wider
 * screens; joints and a valve pop in as the pipe reaches them.
 *
 * Place it as a direct child of <Section> content (its parent element is the
 * content box), absolutely positioned to fill the section (`absolute inset-0`).
 * Decorative only (aria-hidden); fully drawn and static for reduced motion.
 */

type Pt = [number, number]
type Rect = { l: number; t: number; r: number; b: number }
/** Section size and its content box (px, relative to the section); `cols` only for "snake". */
type Box = Rect & { w: number; h: number; cols?: { L: Rect; R: Rect; gridBottom: number } }

/** Drawing starts when the section's top is this far down the screen (0.9 = 90%)… */
const START_AT = 0.9
/** …and finishes when the section's bottom has risen to this height (0.45 = 45%). */
const FINISH_AT = 0.45
/** How quickly the drawn line catches up with the scroll position each frame (lower = smoother/slower). */
const EASE = 0.06

/** Corner radius of the pipe bends, px. */
const BEND = 26
/** Gap between the main pipe and its dashed return line, px. */
const RETURN_GAP = 15

/** Rounded orthogonal path through the points (each interior point becomes a bend). */
function roundedPath(pts: Pt[]): string {
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1]
    const [x, y] = pts[i]
    const [nx, ny] = pts[i + 1]
    const inLen = Math.hypot(x - px, y - py)
    const outLen = Math.hypot(nx - x, ny - y)
    const r = Math.min(BEND, inLen / 2, outLen / 2)
    const ax = x - ((x - px) / inLen) * r
    const ay = y - ((y - py) / inLen) * r
    const bx = x + ((nx - x) / outLen) * r
    const by = y + ((ny - y) / outLen) * r
    d += ` L${ax} ${ay} Q${x} ${y} ${bx} ${by}`
  }
  const [lx, ly] = pts[pts.length - 1]
  return `${d} L${lx} ${ly}`
}

/** A route: its corner points, which segment carries the valve, which get a mid joint. */
type Route = { pts: Pt[]; valveSeg: number; midSegs: number[]; returnOutward: boolean }

/**
 * Loop around the whole content box ("a" / "b"), through the middle of the empty
 * margins: a) in along the top → down left → across the bottom → up right → out top;
 * b) the mirror image, in from the bottom right.
 */
function loopRoute(box: Box, variant: 'a' | 'b', off = 0): Route {
  const xL = Math.max(8, box.l / 2) - off
  const xR = Math.min(box.w - 8, (box.r + box.w) / 2) + off
  const yT = Math.max(8, box.t / 2) - off
  const yB = Math.min(box.h - 8, (box.b + box.h) / 2) + off
  const pts: Pt[] =
    variant === 'a'
      ? [[0, yT], [xL, yT], [xL, yB], [xR, yB], [xR, yT], [box.w, yT]]
      : [[box.w, yB], [xR, yB], [xR, yT], [xL, yT], [xL, yB], [0, yB]]
  return { pts, valveSeg: 2, midSegs: [1, 3], returnOutward: true }
}

/**
 * "snake": threads between two side-by-side content columns (marked with
 * data-pipe-grid on their parent) — in along the top margin, down the left side,
 * under the left column, up through the gap between the columns, over the right
 * column, down the right side and out through the bottom of the section.
 * Falls back to the plain loop when the columns are stacked (phones).
 */
function snakeRoute(box: Box): Route {
  const c = box.cols
  if (!c || c.R.t >= c.L.b - 1) return loopRoute(box, 'a')
  const { L, R, gridBottom } = c
  const yTop = Math.max(8, Math.min(L.t, R.t) / 2)
  const xLeft = Math.max(8, L.l / 2)
  const rowBottom = Math.max(L.b, R.b)
  const yUnder = Math.min(box.h - 8, gridBottom - rowBottom >= 24 ? (rowBottom + gridBottom) / 2 : rowBottom + 16)
  const xGap = (L.r + R.l) / 2
  const xRight = Math.min(box.w - 8, (R.r + box.w) / 2)
  const pts: Pt[] = [
    [0, yTop],
    [xLeft, yTop],
    [xLeft, yUnder],
    [xGap, yUnder],
    [xGap, yTop],
    [xRight, yTop],
    [xRight, box.h],
  ]
  return { pts, valveSeg: 2, midSegs: [1, 4, 5], returnOutward: false }
}

/** The route for a variant. */
function routeFor(box: Box, variant: Variant): Route {
  return variant === 'snake' ? snakeRoute(box) : loopRoute(box, variant)
}

/**
 * A parallel copy of the route, `gap` px to the right-hand side of travel — for the
 * dashed return line. (The loops instead offset outward, via loopRoute's `off`.)
 */
function offsetRoute(pts: Pt[], gap: number): Pt[] {
  const normal = (a: Pt, b: Pt): Pt => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [(-(b[1] - a[1]) / len) * gap, ((b[0] - a[0]) / len) * gap]
  }
  return pts.map((p, i) => {
    const nIn = i > 0 ? normal(pts[i - 1], p) : null
    const nOut = i < pts.length - 1 ? normal(p, pts[i + 1]) : null
    const nx = (nIn?.[0] ?? 0) + (nOut?.[0] ?? 0)
    const ny = (nIn?.[1] ?? 0) + (nOut?.[1] ?? 0)
    return [p[0] + nx, p[1] + ny] as Pt
  })
}

/** Joints at the bends and mid-way along chosen segments; a valve on the route's valve segment. */
function joints(route: Route): { x: number; y: number; at: number; valve?: boolean }[] {
  const { pts } = route
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]))
  const total = seg.reduce((a, b) => a + b, 0) || 1
  const out: { x: number; y: number; at: number; valve?: boolean }[] = []
  let run = 0
  seg.forEach((len, i) => {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[i + 1]
    const mid = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, at: (run + len / 2) / total }
    if (i === route.valveSeg) out.push({ ...mid, valve: true })
    else if (route.midSegs.includes(i)) out.push(mid)
    run += len
    if (i < seg.length - 1) out.push({ x: x1, y: y1, at: run / total }) // each bend
  })
  return out
}

/** Layout box of `el` relative to `ancestor` (ignores CSS transforms, e.g. reveal animations). */
function layoutRect(el: HTMLElement, ancestor: HTMLElement): Rect {
  let x = 0
  let y = 0
  let node: HTMLElement | null = el
  while (node && node !== ancestor) {
    x += node.offsetLeft
    y += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  return { l: x, t: y, r: x + el.offsetWidth, b: y + el.offsetHeight }
}

type Variant = 'a' | 'b' | 'snake'

function PipeRoute({ variant = 'a', className = '' }: { variant?: Variant; className?: string }) {
  const ref = useRef<SVGSVGElement>(null)
  const [box, setBox] = useState<Box | null>(null)
  const [progress, setProgress] = useState(0)

  // Measure the section and its content box; re-measure whenever either resizes
  useLayoutEffect(() => {
    const svg = ref.current
    const section = svg?.closest('section')
    const content = svg?.parentElement
    if (!svg || !section || !content) return

    // For "snake": the two columns it threads between (children of [data-pipe-grid])
    const grid = content.querySelector<HTMLElement>('[data-pipe-grid]')

    const measure = () => {
      const s = section.getBoundingClientRect()
      const c = content.getBoundingClientRect()
      const next: Box = { w: s.width, h: s.height, l: c.left - s.left, r: c.right - s.left, t: c.top - s.top, b: c.bottom - s.top }
      const [left, right] = grid ? (Array.from(grid.children) as HTMLElement[]) : []
      if (grid && left && right) {
        next.cols = { L: layoutRect(left, section), R: layoutRect(right, section), gridBottom: layoutRect(grid, section).b }
      }
      setBox(next)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(section)
    observer.observe(content)
    if (grid) observer.observe(grid)
    return () => observer.disconnect()
  }, [])

  // Draw progress follows the scroll position — slowly, over a long distance:
  //   starts  when the section's top enters the lower screen (90% down)
  //   finishes when the section's bottom has risen to 45% of the screen, i.e. when the
  //            NEXT section's heading ("Two decades of delivery." after "Who We Are")
  //            is around the middle of the screen
  // The drawn line then eases toward that target every frame, so it glides smoothly
  // instead of jumping with each scroll-wheel step.
  useEffect(() => {
    const svg = ref.current
    if (!svg) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setProgress(1)
      return
    }
    const section = svg.closest('section') ?? svg
    let target = 0
    let shown = 0
    let frame = 0

    const measureTarget = () => {
      const r = section.getBoundingClientRect()
      const vh = window.innerHeight
      const start = vh * START_AT // section top at this height → 0%
      const distance = start - (vh * FINISH_AT - r.height) // until section bottom reaches FINISH_AT
      target = Math.min(1, Math.max(0, (start - r.top) / distance))
    }

    const tick = () => {
      shown += (target - shown) * EASE
      if (Math.abs(target - shown) < 0.0005) shown = target
      setProgress(shown)
      frame = shown === target ? 0 : requestAnimationFrame(tick)
    }

    const onScroll = () => {
      measureTarget()
      if (!frame) frame = requestAnimationFrame(tick)
    }

    measureTarget()
    shown = target // no catch-up animation when the page opens mid-way
    setProgress(shown)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const route = box ? routeFor(box, variant) : null
  // Dashed return line alongside the main pipe — only where the margins are roomy
  const roomy = box ? Math.min(box.l, box.w - box.r, box.t) >= 60 : false
  const returnPts =
    box && route
      ? route.returnOutward
        ? loopRoute(box, variant === 'b' ? 'b' : 'a', RETURN_GAP).pts
        : offsetRoute(route.pts, RETURN_GAP)
      : null

  return (
    <svg
      ref={ref}
      viewBox={box ? `0 0 ${box.w} ${box.h}` : undefined}
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
      fill="none"
    >
      {route && (
        <>
          {roomy && returnPts && (
            <path
              d={roundedPath(returnPts)}
              pathLength={1}
              stroke="var(--color-brand)"
              strokeOpacity={0.35}
              strokeWidth={1.5}
              strokeDasharray="1"
              strokeDashoffset={1 - Math.max(0, progress - 0.05)}
            />
          )}
          <path
            d={roundedPath(route.pts)}
            pathLength={1}
            stroke="var(--color-brand)"
            strokeOpacity={0.55}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray="1"
            strokeDashoffset={1 - progress}
          />
          {joints(route).map((j) => {
            const on = progress >= j.at
            return (
              <g
                key={`${Math.round(j.x)}-${Math.round(j.y)}`}
                style={{
                  opacity: on ? 1 : 0,
                  transform: on ? 'scale(1)' : 'scale(0.4)',
                  transformOrigin: `${j.x}px ${j.y}px`,
                  transition: 'opacity .4s ease, transform .5s cubic-bezier(.16,1,.3,1)',
                }}
              >
                {j.valve ? (
                  // Valve: a bow-tie across the pipe with a handle (turned to suit the pipe's direction)
                  <g transform={`translate(${j.x} ${j.y})`}>
                    <path
                      d="M-14 -10 L14 10 V-10 L-14 10 Z"
                      fill="var(--color-paper)"
                      stroke="var(--color-brand)"
                      strokeWidth={2}
                      strokeLinejoin="round"
                    />
                    <path d="M0 0 V-22 M-9 -22 H9" stroke="var(--color-brand)" strokeWidth={2} strokeLinecap="round" />
                  </g>
                ) : (
                  // Joint: a flange ring
                  <circle cx={j.x} cy={j.y} r={7} fill="var(--color-paper)" stroke="var(--color-brand)" strokeWidth={2} />
                )}
              </g>
            )
          })}
        </>
      )}
    </svg>
  )
}

export default PipeRoute
