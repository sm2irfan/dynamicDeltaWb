import { useEffect, useRef, useState, type ReactNode } from 'react'
import { pad } from '../lib/utils'
import type { Project } from '../data/site'

/**
 * Project card slideshow: how many photos it cycles through, how long each
 * stays, and how long the cross-fade takes. While a photo is showing it slowly
 * zooms in ("Ken Burns"), then the next one fades in over it.
 */
const SLIDESHOW_PHOTOS = 8
const SLIDE_MS = 4000
const FADE_MS = 1400
/** How far a photo drifts in while it's on screen (1.08 = 8% closer). */
const KEN_BURNS_SCALE = 1.08

/** Small, stable per-project delay so cards on the same page don't all change at once. */
const staggerMs = (id: string) => [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 2200

/* ---------------------------- Numbered card ----------------------------- */

/**
 * The `01 / Title / body` cell used for values, benefits and process steps.
 * The caller owns the outer wrapper, since its background varies by section.
 */
export function NumberedCard({
  index,
  title,
  body,
}: {
  index: number
  title: string
  body: string
}) {
  return (
    <>
      <span className="brand-gradient inline-flex h-10 w-10 items-center justify-center rounded-xl text-xs font-bold text-paper">
        {pad(index)}
      </span>
      <h3 className="display mt-6 text-2xl">{title}</h3>
      <p className="mt-4 text-sm leading-relaxed text-ink-dim">{body}</p>
    </>
  )
}

/* ----------------------------- Project card ----------------------------- */

/**
 * Image, sector badge, and — optionally — a scope panel that rises on hover.
 * Projects with several photos play a slideshow on their own (no hover needed):
 * each photo slowly zooms in, then the next cross-fades over it. It only runs
 * while the card is on screen and the tab is visible, and not at all for
 * visitors who prefer reduced motion (they see the cover photo).
 */
export function ProjectMedia({
  project,
  scopePanel = false,
  shape = 'aspect-[4/3]',
  children,
}: {
  project: Project
  scopePanel?: boolean
  /** Size of the box; default 4:3. The Home "Selected Work" grid passes `h-full` to fill its cell. */
  shape?: string
  /** Extra overlay content (e.g. a title caption), drawn above the photos */
  children?: ReactNode
}) {
  const hasPhotos = project.gallery.length > 0
  const slides = project.gallery.slice(0, SLIDESHOW_PHOTOS)
  const slideCount = slides.length
  const [shown, setShown] = useState(0)
  const [playing, setPlaying] = useState(false)
  // Mouse over the card: hold the current photo so the Scope panel can be read
  const [paused, setPaused] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  // Play only while on screen and the tab is visible
  useEffect(() => {
    const box = boxRef.current
    if (!box || slideCount < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let onScreen = false
    const update = () => setPlaying(onScreen && document.visibilityState === 'visible')
    const observer = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting
        update()
      },
      { threshold: 0.2 },
    )
    observer.observe(box)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [slideCount])

  // Advance every SLIDE_MS, after a small per-project delay
  useEffect(() => {
    if (!playing || paused) return
    let interval = 0
    const start = window.setTimeout(() => {
      setShown((i) => (i + 1) % slideCount)
      interval = window.setInterval(() => setShown((i) => (i + 1) % slideCount), SLIDE_MS)
    }, SLIDE_MS - FADE_MS + staggerMs(project.id))
    return () => {
      window.clearTimeout(start)
      window.clearInterval(interval)
    }
  }, [playing, paused, slideCount, project.id])

  return (
    <div
      ref={boxRef}
      className={`relative ${shape} overflow-hidden rounded-3xl bg-paper-soft`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {hasPhotos ? (
        // Real project photos are often tall (portrait), unlike the wide card. Show each one
        // whole — object-contain, never cropped — centred on a soft blurred copy of itself
        // that fills the rest of the card.
        // `isolate` keeps the slides' z-index layering inside this box, so the sector badge
        // and the Scope panel (added after it) always sit on top of the photos
        <div className="isolate h-full w-full">
          {slides.map((photo, i) => (
            <div
              key={photo.card}
              aria-hidden={i === 0 ? undefined : true}
              className="absolute inset-0"
              style={
                i === shown
                  ? {
                      // Showing: fade in, and drift slowly closer for as long as it's on screen
                      opacity: 1,
                      zIndex: 1,
                      transform: playing ? `scale(${KEN_BURNS_SCALE})` : 'none',
                      transition: `opacity ${FADE_MS}ms ease-out, transform ${SLIDE_MS + FADE_MS}ms linear`,
                    }
                  : {
                      // Leaving: stays fully visible underneath while the next photo fades in on
                      // top, then disappears (and resets its zoom) — a clean cross-dissolve with
                      // no see-through dip in the middle
                      opacity: 0,
                      zIndex: 0,
                      transform: 'none',
                      transition: `opacity 0s linear ${FADE_MS}ms, transform 0s linear ${FADE_MS}ms`,
                    }
              }
            >
              <img
                src={photo.thumb}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full scale-125 object-cover blur-2xl brightness-90 saturate-125"
              />
              <img
                src={photo.card}
                alt={i === 0 ? project.title : ''}
                loading="lazy"
                decoding="async"
                className="relative h-full w-full object-contain drop-shadow-[0_10px_30px_rgba(0,0,0,0.25)]"
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="h-full w-full transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105">
          <img
            src={project.image}
            alt={project.title}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-ink/50 via-ink/0 to-ink/0 transition-opacity duration-700 group-hover:opacity-0" />

      <span className="absolute top-6 left-6 rounded-full bg-paper/90 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-ink shadow-lg backdrop-blur-sm">
        {project.sector}
      </span>


      {scopePanel && (
        <div className="absolute inset-x-0 bottom-0 translate-y-full rounded-b-3xl bg-ink/90 px-6 py-5 backdrop-blur-sm transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0">
          <p className="text-xs font-bold uppercase tracking-wide text-brand-lit">Scope</p>
          <p className="mt-1 text-sm text-paper">{project.scope}</p>
        </div>
      )}

      {children}
    </div>
  )
}

/** Shown while projects load, so the grid keeps its shape instead of jumping. */
export function ProjectCardSkeleton({ offset = false }: { offset?: boolean }) {
  return (
    <div className={`animate-pulse ${offset ? 'md:mt-20' : ''}`}>
      <div className="aspect-[4/3] rounded-3xl bg-paper-soft" />
      <div className="mt-6 h-7 w-2/3 rounded-full bg-paper-soft" />
      <div className="mt-3 h-4 w-1/3 rounded-full bg-paper-soft" />
    </div>
  )
}

/** Title, location and year beneath a project image. */
export function ProjectMeta({
  project,
  showScope = false,
  as: Heading = 'h3',
}: {
  project: Project
  showScope?: boolean
  as?: 'h2' | 'h3'
}) {
  return (
    <div className="mt-6 flex items-start justify-between gap-6">
      <div>
        <Heading className="display text-2xl transition-colors duration-300 group-hover:text-brand-deep md:text-3xl">
          {project.title}
        </Heading>
        <p className="mt-2 text-sm font-medium text-ink-dim">{project.location}</p>
      </div>

      <div className="text-right">
        <p className="text-sm font-bold text-brand-deep">{project.year}</p>
        {showScope && <p className="mt-2 text-xs text-ink-dim">{project.scope}</p>}
      </div>
    </div>
  )
}

/* ------------------------------ Detail list ----------------------------- */

/** Bulleted capability chips — used under each service division. */
export function PointList({ points }: { points: readonly string[] }) {
  return (
    <ul className="mt-10 grid gap-3 sm:grid-cols-2">
      {points.map((point) => (
        <li
          key={point}
          className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-5 py-4 text-sm font-medium text-ink-dim transition-colors duration-300 hover:border-brand hover:text-ink"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/15 text-xs text-brand-deep">
            &#10003;
          </span>
          {point}
        </li>
      ))}
    </ul>
  )
}

/* --------------------------------- Row ---------------------------------- */

/** Card row used by the timeline and the careers list. */
export function Row({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`card group grid gap-4 px-6 py-8 md:gap-8 md:px-8 ${className}`}
    >
      {children}
    </div>
  )
}
