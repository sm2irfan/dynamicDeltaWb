import { useMemo, useState } from 'react'
import Reveal from '../components/Reveal'
import TextSpotlight from '../components/TextSpotlight'
import ProjectGallery from '../components/ProjectGallery'
import { Button, PageHero, Section } from '../components/ui'
import { ProjectCardSkeleton, ProjectMedia, ProjectMeta } from '../components/cards'
import type { Project } from '../data/site'
import { useProjects } from '../hooks/useProjects'
import { pad } from '../lib/utils'

function Projects() {
  const projectsState = useProjects()
  const projects = useMemo(
    () => (projectsState.status === 'ready' ? projectsState.projects : []),
    [projectsState],
  )
  const sectors = useMemo(
    () => ['All', ...Array.from(new Set(projects.map((p) => p.sector)))],
    [projects],
  )
  const [filter, setFilter] = useState('All')
  const [viewing, setViewing] = useState<Project | null>(null)

  const visible = filter === 'All' ? projects : projects.filter((p) => p.sector === filter)

  return (
    <>
      <PageHero
        eyebrow="Selected Work"
        title="Commissioned. Certified. Standing."
        lead="Industrial, commercial and residential programmes delivered across Dubai and the wider Gulf."
        image="https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=2400&q=80"
      />

      <Section>
        <Reveal className="flex flex-wrap items-center gap-3">
          {sectors.map((sector) => (
            <button
              key={sector}
              type="button"
              onClick={() => setFilter(sector)}
              className={`rounded-full border px-6 py-3 text-sm font-semibold transition-all duration-300 ${
                filter === sector
                  ? 'brand-gradient border-transparent text-paper shadow-md'
                  : 'border-line text-ink-dim hover:border-brand hover:text-ink'
              }`}
            >
              {sector}
            </button>
          ))}
          <span className="ml-auto text-sm font-semibold text-ink-dim">
            {pad(visible.length)} Projects
          </span>
        </Reveal>

        <div className="mt-16 grid gap-10 md:grid-cols-2 md:gap-12">
          {projectsState.status === 'loading' &&
            [0, 1, 2, 3].map((i) => <ProjectCardSkeleton key={i} offset={i % 2 === 1} />)}

          {visible.map((project, i) => (
            <Reveal
              // Re-key on the filter so cards re-animate when the set changes
              key={`${filter}-${project.id}`}
              delay={(i % 2) * 100}
              className={i % 2 === 1 ? 'md:mt-20' : ''}
            >
              {project.gallery.length > 0 ? (
                // The whole card opens the photo gallery — by click, or Enter/Space for keyboard users
                <article
                  role="button"
                  tabIndex={0}
                  aria-label={`Open photos of ${project.title}`}
                  onClick={() => setViewing(project)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setViewing(project)
                    }
                  }}
                  className="group cursor-pointer rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-4 focus-visible:ring-offset-paper"
                >
                  <ProjectMedia project={project} scopePanel />
                  <ProjectMeta project={project} as="h2" />
                </article>
              ) : (
                <article className="group">
                  <ProjectMedia project={project} scopePanel />
                  <ProjectMeta project={project} as="h2" />
                </article>
              )}
            </Reveal>
          ))}
        </div>
      </Section>

      {viewing && <ProjectGallery project={viewing} onClose={() => setViewing(null)} />}

      <Section className="bg-paper-soft text-center">
        <Reveal>
          <p className="eyebrow justify-center">What&rsquo;s Next</p>
          <TextSpotlight>
            <h2 className="display mx-auto mt-8 max-w-3xl text-4xl md:text-6xl">
              Your project belongs <span className="text-brand-deep italic">on this page.</span>
            </h2>
          </TextSpotlight>
          <div className="mt-12 flex justify-center">
            <Button to="/contact">Start the Conversation</Button>
          </div>
        </Reveal>
      </Section>
    </>
  )
}

export default Projects
