import { useEffect, useState, type CSSProperties, type RefObject } from 'react'

/**
 * Electrical wires in the top bar (every page, at the top of the page only):
 *   1. from the logo's red band to the menu pill, with a resistor in the middle
 *   2. from the menu pill's right end, a step down just below the bar, then right
 *      to the screen edge, with a second resistor — passing under the phone number
 *      and "Get a Quote", never behind them
 * Positions are measured from the real logo and menu, so they fit every screen.
 * A glowing current pulse runs along each wire (same .circuit-pulse as the hero).
 * Large screens only (the menu pill is hidden on smaller ones). Decorative only.
 */

type Geo = { w: number; h: number; right: number; logo: DOMRect; pill: DOMRect }

/** Resistor zig-zag centred on (cx, y), `width` wide. */
function resistor(cx: number, y: number, width = 56, peaks = 6, amp = 9): string {
  const x0 = cx - width / 2
  const step = width / (peaks * 2)
  let d = `M${x0} ${y}`
  for (let i = 1; i < peaks * 2; i++) d += ` L${x0 + step * i} ${y + (i % 2 ? -amp : amp)}`
  return `${d} L${x0 + width} ${y}`
}

/**
 * The same zig-zag as a continuation of a wire path: from the wire's current point
 * at the resistor's left end, through the zig-zag, to its right end. Building the
 * zig-zag INTO the wire makes the running current pulse follow it up and down.
 */
function resistorInWire(cx: number, y: number, width = 56): string {
  const x0 = cx - width / 2
  return ` H${x0}${resistor(cx, y, width).replace(/^M[^L]+/, ' ')}`
}

function NavCircuit({ containerRef, visible }: { containerRef: RefObject<HTMLElement | null>; visible: boolean }) {
  const [geo, setGeo] = useState<Geo | null>(null)

  // useEffect (not useLayoutEffect): the parent's ref is only attached after child
  // layout effects run, so it would still be null there and nothing would be drawn
  useEffect(() => {
    const box = containerRef.current
    if (!box) return
    const measure = () => {
      const logoEl = box.querySelector<HTMLElement>('a.logo')
      const pillEl = box.querySelector<HTMLElement>('nav')
      const b = box.getBoundingClientRect()
      if (!logoEl || !pillEl || pillEl.offsetWidth === 0) {
        setGeo(null) // menu pill hidden (smaller screens)
        return
      }
      const rel = (r: DOMRect) => new DOMRect(r.left - b.left, r.top - b.top, r.width, r.height)
      setGeo({
        w: b.width,
        h: b.height,
        right: document.documentElement.clientWidth - b.left, // the screen's right edge
        logo: rel(logoEl.getBoundingClientRect()),
        pill: rel(pillEl.getBoundingClientRect()),
      })
    }
    measure()
    // Re-measure whenever the bar, the logo or the menu pill changes size — including
    // when the pill first becomes visible once the styles load, and after web fonts
    // load (they change the pill's width)
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    const logoEl = box.querySelector('a.logo')
    const pillEl = box.querySelector('nav')
    if (logoEl) observer.observe(logoEl)
    if (pillEl) observer.observe(pillEl)
    document.fonts?.ready.then(measure)
    window.addEventListener('load', measure)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('load', measure)
      window.removeEventListener('resize', measure)
    }
  }, [containerRef])

  if (!geo) return null
  const { logo, pill, h, right } = geo

  // Wire 1: logo's red band (ends ~95% across the artwork, half-way down) → menu pill
  const x1 = logo.left + logo.width * 0.95
  const y1 = logo.top + logo.height * 0.5
  const y2 = pill.top + pill.height / 2
  const xMid = (x1 + pill.left) / 2
  const wire1 = `M${x1} ${y1} H${xMid - 40} L${xMid - 28} ${y2}${resistorInWire(xMid + 6, y2)} H${pill.left}`
  const res1 = resistor(xMid + 6, y2)

  // Wire 2: menu pill's right end → step down below the bar → out to the screen edge
  const xa = pill.right
  const xb = xa + 24
  const yLow = h + 18
  const resX = xb + (right - xb) * 0.3
  const wire2 = `M${xa} ${y2} H${xb - 10} Q${xb} ${y2} ${xb} ${y2 + 10} V${yLow - 10} Q${xb} ${yLow} ${xb + 10} ${yLow}${resistorInWire(resX, yLow, 64)} H${right}`
  const res2 = resistor(resX, yLow, 64)

  const wires = [
    { d: wire1, dur: 3.4, delay: 0.3 },
    { d: wire2, dur: 5.2, delay: 1.6 },
  ]

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 -z-10 overflow-visible transition-opacity duration-500"
      width={right}
      height={yLow + 20}
      style={{ opacity: visible ? 1 : 0 }}
      fill="none"
    >
      <g stroke="var(--color-brand)" strokeOpacity={0.45} strokeWidth={1.8} strokeLinejoin="round">
        {wires.map((w) => (
          <path key={w.d} d={w.d} />
        ))}
      </g>
      {/* Resistors: zig-zags drawn on the wires */}
      <g stroke="var(--color-brand)" strokeOpacity={0.85} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {[res1, res2].map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      {/* Current pulses */}
      <g stroke="var(--color-brand-lit)" strokeWidth={2.6} strokeLinecap="round">
        {wires.map((w) => (
          <path
            key={`p-${w.d}`}
            d={w.d}
            pathLength={1}
            strokeDasharray="0.1 2"
            className="circuit-pulse"
            style={{ '--dur': `${w.dur}s`, '--delay': `${w.delay}s`, '--pulse': 0.1 } as CSSProperties}
          />
        ))}
      </g>
    </svg>
  )
}

export default NavCircuit
