import { useEffect, useState } from 'react'
import { API_BASE } from './careersApi'

/** A background picture in two sizes: ~2400px for desktops, ~1200px for phones. */
export type HeroImage = { full: string; medium: string }

/** Built-in Home background, used until/unless one is uploaded in the admin page. */
export const DEFAULT_HOME_HERO: HeroImage = {
  full: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=2400&q=80',
  medium: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
}

const CACHE_KEY = 'dd-home-hero'
/** First visit only: how long to wait for the API before showing the default picture. */
const WAIT_MS = 1500

function readCache(): HeroImage | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    return parsed?.full && parsed?.medium ? parsed : null
  } catch {
    return null // private mode / blocked storage — just fetch
  }
}

function writeCache(hero: HeroImage) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(hero))
  } catch {
    /* storage unavailable — fine, it's only a speed-up */
  }
}

/**
 * The Home page background chosen in the admin page ("Home page" tab).
 *
 * Returns null while undecided, so the page never flashes the wrong picture:
 * - returning visitors get the remembered picture immediately (then it's re-checked);
 * - first-time visitors wait for the API, at most WAIT_MS, then get the default.
 */
export function useHomeHero(): HeroImage | null {
  const [hero, setHero] = useState<HeroImage | null>(() => readCache())

  useEffect(() => {
    const controller = new AbortController()
    const fallback = window.setTimeout(() => setHero((h) => h ?? DEFAULT_HOME_HERO), WAIT_MS)

    fetch(`${API_BASE}/site.php`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (!data?.ok) throw new Error(data?.error ?? 'site settings unavailable')
        const chosen: HeroImage = data.homeHero?.full ? data.homeHero : DEFAULT_HOME_HERO
        writeCache(chosen)
        setHero((current) => (current?.full === chosen.full ? current : chosen))
      })
      .catch(() => {
        if (!controller.signal.aborted) setHero((h) => h ?? DEFAULT_HOME_HERO)
      })
      .finally(() => window.clearTimeout(fallback))

    return () => {
      controller.abort()
      window.clearTimeout(fallback)
    }
  }, [])

  return hero
}
