import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import type { Project } from '../data/site'
import { getLenis } from '../lib/lenis'

/** Minimum horizontal swipe (px) that counts as next/previous on touch screens. */
const SWIPE_PX = 50

/**
 * Full-screen photo gallery for one project: large photo with a soft fade,
 * arrows / keyboard (← → Esc) / swipe, a counter, and a thumbnail strip.
 */
function ProjectGallery({
  project,
  startAt = 0,
  onClose,
}: {
  project: Project
  startAt?: number
  onClose: () => void
}) {
  const photos = project.gallery
  const count = photos.length
  const [index, setIndex] = useState(startAt)
  const [loaded, setLoaded] = useState<Record<number, boolean>>({})

  const dialogRef = useRef<HTMLDivElement>(null)
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([])
  const swipeStart = useRef<number | null>(null)

  const go = useCallback((delta: number) => setIndex((i) => (i + delta + count) % count), [count])

  // Lock page scroll and take focus while open; restore both on close
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    const lenis = getLenis()
    lenis?.stop()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus()
    return () => {
      document.body.style.overflow = prevOverflow
      lenis?.start()
      previouslyFocused?.focus()
    }
  }, [])

  // Keyboard: arrows to browse, Escape to close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, onClose])

  // Keep the active thumbnail in view, and preload the neighbours for instant flips
  useEffect(() => {
    thumbRefs.current[index]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    for (const n of [index + 1, index - 1]) {
      const photo = photos[(n + count) % count]
      if (photo) new Image().src = photo.full
    }
  }, [index, photos, count])

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') swipeStart.current = e.clientX
  }
  const onPointerUp = (e: PointerEvent) => {
    if (swipeStart.current === null) return
    const dx = e.clientX - swipeStart.current
    swipeStart.current = null
    if (Math.abs(dx) >= SWIPE_PX) go(dx < 0 ? 1 : -1)
  }

  if (count === 0) return null
  const photo = photos[index]

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} — photo gallery`}
      tabIndex={-1}
      data-lenis-prevent
      className="gallery-in fixed inset-0 z-[60] flex flex-col bg-[#0d0b08]/[0.97] text-paper outline-none"
    >
      {/* Header: title, location, counter, close */}
      <div className="flex items-start justify-between gap-6 px-5 pt-5 sm:px-10 sm:pt-8">
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-[0.2em] text-brand-lit uppercase">
            {project.sector} · {project.scope}
          </p>
          <h2 className="display mt-2 truncate text-2xl sm:text-4xl">{project.title}</h2>
          <p className="mt-1 text-sm text-paper/60">
            {project.location}
            {project.year ? ` · ${project.year}` : ''}
          </p>
          {project.description && (
            <p className="mt-2 hidden max-w-2xl text-sm leading-relaxed text-paper/75 md:line-clamp-2">
              {project.description}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <span className="font-mono text-sm text-paper/70 tabular-nums">
            {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-paper/20 text-lg transition-colors hover:border-brand-lit hover:text-brand-lit"
          >
            &#10005;
          </button>
        </div>
      </div>

      {/* Stage */}
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 py-4 select-none sm:px-24 sm:py-6"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipeStart.current = null)}
        style={{ touchAction: 'pan-y' }}
      >
        {!loaded[index] && (
          <div className="absolute h-10 w-10 animate-spin rounded-full border-2 border-paper/20 border-t-brand-lit" />
        )}
        <img
          key={photo.full}
          src={photo.full}
          alt={`${project.title} — photo ${index + 1} of ${count}`}
          onLoad={() => setLoaded((l) => ({ ...l, [index]: true }))}
          draggable={false}
          className={`gallery-photo max-h-full max-w-full rounded-2xl object-contain shadow-2xl ${
            loaded[index] ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous photo"
              className="absolute top-1/2 left-2 hidden h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full border border-paper/20 bg-paper/5 text-2xl backdrop-blur-sm transition-all hover:border-brand-lit hover:bg-brand/30 sm:left-6 sm:flex"
            >
              &#8592;
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next photo"
              className="absolute top-1/2 right-2 hidden h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full border border-paper/20 bg-paper/5 text-2xl backdrop-blur-sm transition-all hover:border-brand-lit hover:bg-brand/30 sm:right-6 sm:flex"
            >
              &#8594;
            </button>
          </>
        )}
      </div>

      {/* Thumbnails */}
      {count > 1 && (
        <div className="gallery-thumbs flex gap-3 overflow-x-auto px-5 pb-6 sm:justify-center sm:px-10 sm:pb-8">
          {photos.map((p, i) => (
            <button
              key={p.thumb}
              ref={(el) => {
                thumbRefs.current[i] = el
              }}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index ? 'true' : undefined}
              className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl transition-all duration-300 sm:h-20 sm:w-28 ${
                i === index
                  ? 'opacity-100 ring-2 ring-brand-lit ring-offset-2 ring-offset-[#0d0b08]'
                  : 'opacity-45 hover:opacity-90'
              }`}
            >
              <img src={p.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body,
  )
}

export default ProjectGallery
