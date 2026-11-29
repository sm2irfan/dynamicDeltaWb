import { useMemo, useState } from 'react'
import Reveal from '../components/Reveal'
import ProjectGallery from '../components/ProjectGallery'
import { Button, PageHero, Section } from '../components/ui'
import { ProjectMedia, ProjectMeta } from '../components/cards'
import { projects, type Project } from '../data/site'
import { pad } from '../lib/utils'

function Projects() {
  const sectors = useMemo(
    () => ['All', ...Array.from(new Set(projects.map((p) => p.sector)))],
    [],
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
          {visible.map((project, i) => (
            <Reveal
              // Re-key on the filter so cards re-animate when the set changes
              key={`${filter}-${project.id}`}
              delay={(i % 2) * 100}
              className={i % 2 === 1 ? 'md:mt-20' : ''}
            >
              {project.gallery.length > 0 ? (
                // Whole card opens the gallery on click; the button below is the
                // keyboard / screen-reader control for the same action.
                <article className="group cursor-pointer" onClick={() => setViewing(project)}>
                  <ProjectMedia project={project} scopePanel />
                  <ProjectMeta project={project} as="h2" />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setViewing(project)
                    }}
                    className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-brand-deep"
                  >
                    View all {project.gallery.length} {project.gallery.length === 1 ? 'photo' : 'photos'}
                    <span className="inline-block h-px w-8 bg-brand-deep transition-all duration-500 group-hover:w-14" />
                  </button>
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
          <h2 className="display mx-auto mt-8 max-w-3xl text-4xl md:text-6xl">
            Your project belongs <span className="text-brand-deep italic">on this page.</span>
          </h2>
          <div className="mt-12 flex justify-center">
            <Button to="/contact">Start the Conversation</Button>
          </div>
        </Reveal>
      </Section>
    </>
  )
}

export default Projects
