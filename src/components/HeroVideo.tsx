import { useEffect, useRef, useState } from 'react'
// 720p web copy (3.1 MB) of the 1080p original (Dynamic_Delta_MEP_Inside.mp4, 13.9 MB) —
// same picture in this window size, ~4.5× faster to download. Re-create it after
// replacing the original with:
//   ffmpeg -i Dynamic_Delta_MEP_Inside.mp4 -vf "scale=1280:-2:flags=lanczos" -c:v libx264
//          -preset slow -tune animation -crf 26 -profile:v high -level 4.0 -pix_fmt yuv420p
//          -r 30 -an -movflags +faststart Dynamic_Delta_MEP_Inside_720p.mp4
import mepVideo from '../assets/Dynamic_Delta_MEP_Inside_720p.mp4'

/**
 * Looping video window for the Home hero. Muted (the clip has no sound), so
 * browsers allow it to autoplay. It always plays: whenever the browser pauses
 * it (tab switch, power saving, autoplay blocked until the first tap/scroll),
 * it is started again. There is deliberately no pause control.
 */
function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const tryPlay = () => {
      if (video.paused) video.play().catch(() => {}) // blocked → retried on the next trigger below
    }
    tryPlay()

    const onVisible = () => {
      if (document.visibilityState === 'visible') tryPlay()
    }
    // Some phones (e.g. iOS low-power mode) block autoplay until the first touch or scroll
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('pointerdown', tryPlay, { passive: true })
    window.addEventListener('scroll', tryPlay, { passive: true })
    video.addEventListener('pause', tryPlay)

    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('pointerdown', tryPlay)
      window.removeEventListener('scroll', tryPlay)
      video.removeEventListener('pause', tryPlay)
    }
  }, [])

  return (
    <figure className="relative aspect-video overflow-hidden rounded-3xl bg-ink shadow-[0_30px_70px_-25px_rgba(23,20,15,0.55)] ring-1 ring-ink/10">
      <video
        ref={videoRef}
        src={mepVideo}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        disablePictureInPicture
        onCanPlay={() => setReady(true)}
        aria-label="Inside a Dynamic Delta MEP installation"
        className={`pointer-events-none h-full w-full object-cover transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* Soft shading so the label stays readable over any frame */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/40 via-transparent to-ink/25" />

      <figcaption className="pointer-events-none absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-ink/60 px-3.5 py-1.5 text-[0.6875rem] font-bold tracking-[0.14em] text-paper uppercase backdrop-blur-sm">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-lit opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-lit" />
        </span>
        Inside our MEP works
      </figcaption>
    </figure>
  )
}

export default HeroVideo
