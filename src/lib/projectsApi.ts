import { API_BASE } from './careersApi'
import type { Project } from '../data/site'

/** One project as returned by server/api/projects.php */
type ApiProject = {
  id: string
  title: string
  sector: string
  location: string
  year: string
  scope: string
  description: string | null
  showOnHome: boolean
  image: string
  gallery: { full: string; card: string; thumb: string; width: number; height: number }[]
}

/**
 * Projects managed in the admin page (Projects tab). Photos are hosted on the
 * cPanel server; the API already returns them in the gallery's three sizes.
 */
export async function fetchProjects(signal?: AbortSignal): Promise<Project[]> {
  const res = await fetch(`${API_BASE}/projects.php`, { signal })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data?.ok || !Array.isArray(data.projects)) {
    throw new Error(data?.error ?? `Could not load projects (${res.status})`)
  }

  return (data.projects as ApiProject[]).map((p) => ({
    id: p.id,
    title: p.title,
    sector: p.sector,
    location: p.location,
    year: p.year,
    scope: p.scope,
    description: p.description,
    showOnHome: p.showOnHome,
    image: p.image,
    gallery: p.gallery.map((g, i) => ({
      full: g.full,
      card: g.card,
      thumb: g.thumb,
      name: `${p.title} ${i + 1}`,
    })),
  }))
}
