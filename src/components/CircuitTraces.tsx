import type { CSSProperties } from 'react'

/**
 * Decorative MEP / electrical layer for the Home hero: PCB-style traces
 * (straight runs with 45° bends) coming in from the edges and ending in
 * contact pads, a few electrical symbols, and small glowing "current" pulses
 * that travel along the wires (CSS .circuit-pulse in index.css).
 *
 * Drawn in a 1600×900 box, scaled to cover the hero (edges crop on narrow
 * screens). Kept to the right side and edges, away from the headline.
 * Decorative only (aria-hidden); pulses stop for reduced-motion visitors.
 */

/** `left`: drawn only when the whole layer is shown (not with side="right"). */
type Trace = { d: string; pad: [number, number]; dur: number; delay: number; left?: boolean }

// The video window sits roughly at x 900–1520, y 330–690 of this box, so the wires
// end just above or below it (as if feeding power into it) — never hidden behind it.
// The top bar (logo, menu, phone, Get a Quote) covers about y 0–150, so nothing is
// placed there: wires only pass through it vertically, and the layer is faded out
// under the bar (see the mask on the <svg>). Wires never cross each other.
const TRACES: Trace[] = [
  // From the right edge, in and down to a pad above the video
  { d: 'M1600 290 H1250 L1215 325', pad: [1215, 325], dur: 4.2, delay: 0 },
  // From the top, down, across to a pad (carries the resistor) — below the top bar
  { d: 'M960 0 V140 L1020 200 H1380', pad: [1380, 200], dur: 5.4, delay: 1.1 },
  // From the top right, down and across to a pad above the video
  { d: 'M1440 0 V215 L1400 255 H1300', pad: [1300, 255], dur: 3.8, delay: 2.2 },
  // From the right edge, below the video, to a pad (lightning node above it)
  { d: 'M1600 790 H1490 L1440 740', pad: [1440, 740], dur: 4.6, delay: 0.6 },
  // From the bottom, up and across to a pad under the video (carries the capacitor)
  // (the coil's loops are part of the wire, so the current pulse runs through them)
  { d: 'M780 900 V810 L830 760 H875 A12.5 16 0 0 1 900 760 A12.5 16 0 0 1 925 760 A12.5 16 0 0 1 950 760 A12.5 16 0 0 1 975 760 H1200 L1250 710', pad: [1250, 710], dur: 6.2, delay: 1.7, left: true },
  // Along the very bottom, from the left, to a grounded pad
  { d: 'M0 872 H460 L500 832 H560', pad: [560, 832], dur: 5.8, delay: 3, left: true },
]

/**
 * Earth (ground) connections: a short wire ending in an earth symbol, with its own
 * current pulse flowing into the earth. `at` is where the wire meets the symbol's
 * longest bar; `up` turns the symbol to point upward (wire arriving from below).
 */
type Earth = { d: string; at: [number, number]; up: boolean; dur: number; delay: number; left?: boolean }

const EARTHS: Earth[] = [
  // Rising from the bottom edge, right of the "Start a Project" button
  { d: 'M622 900 V760', at: [622, 760], up: true, dur: 3.6, delay: 0.4, left: true },
  // From the pad under the video: right, then down into the earth
  { d: 'M1250 710 H1282 V752', at: [1282, 752], up: false, dur: 2.8, delay: 1.3, left: true },
  // From the lower-right pad: up, right, and up again into the earth
  { d: 'M1440 740 V705 H1531 V647', at: [1531, 647], up: true, dur: 3.2, delay: 2.4 },
]

/** Earth symbol: three bars (long, medium, short) at the end of a wire. */
function earthBars([x, y]: [number, number], up: boolean): string {
  const step = up ? -9 : 9
  return [
    [18, 0],
    [12, step],
    [6, step * 2],
  ]
    .map(([half, dy]) => `M${x - half} ${y + dy} H${x + half}`)
    .join(' ')
}

/** Pulse length as a fraction of each trace (pathLength = 1). */
const PULSE = 0.07

function CircuitTraces({
  className = '',
  side = 'all',
  onDark = false,
}: {
  className?: string
  /** "right": only the wires on the right (inner-page banners, whose title sits on the left) */
  side?: 'all' | 'right'
  /** Brighter wires for dark photo banners (the default is tuned for the light Home hero) */
  onDark?: boolean
}) {
  const traces = side === 'all' ? TRACES : TRACES.filter((t) => !t.left)
  const earths = side === 'all' ? EARTHS : EARTHS.filter((e) => !e.left)

  return (
    <svg
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
      // Fade the whole layer out under the fixed top bar (~124px tall), so no wire or
      // symbol ever sits behind the logo, menu, phone number or Get a Quote button
      style={{
        maskImage: 'linear-gradient(to bottom, transparent 0, transparent 120px, #000 170px)',
        WebkitMaskImage: 'linear-gradient(to bottom, transparent 0, transparent 120px, #000 170px)',
      }}
      fill="none"
    >
      <defs>
        <filter id="circuit-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Wires */}
      <g
        stroke={onDark ? 'var(--color-brand-lit)' : 'var(--color-brand)'}
        strokeOpacity={onDark ? 0.6 : 0.32}
        strokeWidth={onDark ? 1.8 : 1.6}
        strokeLinejoin="round"
      >
        {[...traces, ...earths].map((t) => (
          <path key={t.d} d={t.d} />
        ))}
      </g>

      {/* Travelling current pulses (earth wires are short, so their pulse is longer) */}
      <g stroke="var(--color-brand-lit)" strokeWidth={3} strokeLinecap="round" filter="url(#circuit-glow)">
        {[...traces.map((t) => ({ ...t, len: PULSE })), ...earths.map((e) => ({ ...e, len: 0.2 }))].map((t) => (
          <path
            key={`pulse-${t.d}`}
            d={t.d}
            pathLength={1}
            // One dash, then a gap longer than the whole wire, so only one pulse is ever visible
            strokeDasharray={`${t.len} 2`}
            className="circuit-pulse"
            style={{ '--dur': `${t.dur}s`, '--delay': `${t.delay}s`, '--pulse': t.len } as CSSProperties}
          />
        ))}
      </g>

      {/* Earth symbols at the ends of the earth wires */}
      <g stroke="var(--color-brand)" strokeOpacity={0.7} strokeWidth={2.2} strokeLinecap="round">
        {earths.map((e) => (
          <path key={`earth-${e.d}`} d={earthBars(e.at, e.up)} />
        ))}
      </g>

      {/* Contact pads at the inner ends */}
      {traces.map((t, i) => (
        <g key={`pad-${t.d}`}>
          <circle
            cx={t.pad[0]}
            cy={t.pad[1]}
            r={9}
            fill="var(--color-brand)"
            fillOpacity={0.18}
            className="circuit-pad"
            style={{ '--delay': `${i * 0.7}s` } as CSSProperties}
          />
          <circle cx={t.pad[0]} cy={t.pad[1]} r={4.5} fill="var(--color-paper)" stroke="var(--color-brand)" strokeWidth={1.8} />
        </g>
      ))}

      {/* Electrical symbols — all on the left-hand wires, so only with the full layer */}
      {side === 'all' && (
        <g stroke="var(--color-brand)" strokeOpacity={0.55} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          {/* Coil (inductor) on the long run under the video, beside the capacitor (an LC pair):
              four rounded loops. Kept low: near the top it would fall in the fade under the top bar. */}
          <path d="M870 760 H875 A12.5 16 0 0 1 900 760 A12.5 16 0 0 1 925 760 A12.5 16 0 0 1 950 760 A12.5 16 0 0 1 975 760 H990" />

          {/* Capacitor plates across the lower run */}
          <path d="M1012 744 V776 M1028 744 V776" strokeWidth={2.4} />

          {/* Ground symbol under the bottom-left pad */}
          <path d="M560 841 V853 M542 853 H578 M549 862 H571 M556 871 H564" />
        </g>
      )}

      {/* Lightning node just past the lower-right pad */}
      <g transform="translate(1500 740)">
        <circle r={17} fill="var(--color-paper)" fillOpacity={0.85} stroke="var(--color-brand)" strokeOpacity={0.6} strokeWidth={1.6} />
        <path d="M2 -10 L-6 2 H0 L-2 10 L6 -2 H0 Z" fill="var(--color-brand)" fillOpacity={0.85} />
      </g>
    </svg>
  )
}

export default CircuitTraces
