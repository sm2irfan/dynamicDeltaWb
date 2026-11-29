import { useEffect, useState } from 'react'
import { projects as builtInProjects, type Project } from '../data/site'
import { fetchProjects } from '../lib/projectsApi'

export type ProjectsState = { status: 'loading' } | { status: 'ready'; projects: Project[] }

/**
 * Projects for the Projects page and the Home page's "Selected Work": loaded
 * from the admin-managed database. If the API can't be reached (GitHub Pages
 * copy, server down, not deployed yet), the projects built into the site
 * (src/data/site.ts) are shown instead, so the pages are never empty.
 */
export function useProjects(): ProjectsState {
  const [state, setState] = useState<ProjectsState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    fetchProjects(controller.signal)
      .then((projects) => setState({ status: 'ready', projects }))
      .catch((err) => {
        if (controller.signal.aborted) return
        console.warn('Projects API unavailable — showing built-in projects.', err)
        setState({ status: 'ready', projects: builtInProjects })
      })
    return () => controller.abort()
  }, [])

  return state
}
