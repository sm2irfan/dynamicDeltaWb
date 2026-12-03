import { useEffect, useState } from 'react'
import Reveal from '../components/Reveal'
import ApplyModal from '../components/ApplyModal'
import { PageHero, Section, SectionHeading } from '../components/ui'
import { NumberedCard, Row } from '../components/cards'
import { company } from '../data/site'
import { mailHref } from '../lib/utils'
import { fetchJobs, type Job, type JobsResponse } from '../lib/careersApi'

/** Openings come from the careers database (managed at /new/ddadmin/) via the PHP API. */
type JobsState =
  | { status: 'loading' }
  | { status: 'error' }
  | ({ status: 'ready' } & JobsResponse)

function useJobs(): JobsState {
  const [state, setState] = useState<JobsState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    fetchJobs(controller.signal)
      .then((data) => setState({ status: 'ready', ...data }))
      .catch((err) => {
        if (!controller.signal.aborted) {
          console.error(err)
          setState({ status: 'error' })
        }
      })
    return () => controller.abort()
  }, [])

  return state
}

/** Shown while loading, so the section keeps its height instead of jumping. */
function JobRowSkeleton() {
  return (
    <div className="card grid animate-pulse items-center gap-4 px-6 py-8 md:grid-cols-[2fr_1fr_1fr_auto] md:gap-8 md:px-8">
      <div className="h-8 w-3/4 rounded-full bg-paper-soft" />
      <div className="h-4 w-1/2 rounded-full bg-paper-soft" />
      <div className="h-4 w-2/3 rounded-full bg-paper-soft" />
      <div className="h-9 w-28 rounded-full bg-paper-soft" />
    </div>
  )
}

/** Fallback when there are no openings or the server can't be reached. */
function JobsNotice({ title }: { title: string }) {
  return (
    <div className="card px-6 py-10 text-center md:px-8">
      <p className="display text-2xl">{title}</p>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-dim">
        Send your CV to{' '}
        <a href={mailHref(company.email, 'Application')} className="font-semibold text-brand-deep hover:text-brand">
          {company.email}
        </a>{' '}
        and we&rsquo;ll be in touch when a suitable role opens.
      </p>
    </div>
  )
}

const benefits = [
  {
    title: 'Continuous Learning',
    body: 'Certification pathways and training budgets across every discipline the group holds.',
  },
  {
    title: 'Care for People',
    body: 'Housing, transport, medical cover and a leadership team that knows your name.',
  },
  {
    title: 'Safety First',
    body: 'HSE is the precondition for every hour worked — never a target we trade against.',
  },
  {
    title: 'Real Progression',
    body: 'Our engineers grow into division leads. Most of our management started on site.',
  },
]

function Careers() {
  const jobsState = useJobs()
  const [applyingTo, setApplyingTo] = useState<Job | null>(null)

  return (
    <>
      <PageHero
        eyebrow="Careers"
        title="Build a career that stands up."
        lead="We hire engineers and technicians who take the work personally — and we invest in them for the long term."
        image="https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=2400&q=80"
      />

      {/* Open roles */}
      <Section>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <Reveal>
            <SectionHeading eyebrow="Open Positions">
              Currently <span className="text-brand-deep italic">hiring</span>
            </SectionHeading>
          </Reveal>
          <Reveal delay={120}>
            <p className="max-w-sm text-sm leading-relaxed text-ink-dim">
              Don&rsquo;t see your discipline? Send your CV to{' '}
              <a
                href={mailHref(company.email)}
                className="font-semibold text-brand-deep transition-colors hover:text-brand"
              >
                {company.email}
              </a>{' '}
              — we keep strong applications on file.
            </p>
          </Reveal>
        </div>

        <div className="mt-16 space-y-4">
          {jobsState.status === 'loading' && [0, 1, 2].map((i) => <JobRowSkeleton key={i} />)}

          {jobsState.status === 'error' && <JobsNotice title="Open positions are unavailable right now" />}

          {jobsState.status === 'ready' && jobsState.jobs.length === 0 && (
            <JobsNotice title="No open positions at the moment" />
          )}

          {jobsState.status === 'ready' &&
            jobsState.jobs.map((job, i) => (
              <Reveal key={job.id} delay={i * 70}>
                {/* Whole row opens the form on click; the Apply button is the
                    keyboard / screen-reader control for the same action. */}
                <div onClick={() => setApplyingTo(job)}>
                <Row className="cursor-pointer items-center md:grid-cols-[2fr_1fr_1fr_auto]">
                  <h3 className="display text-2xl transition-colors duration-300 group-hover:text-brand-deep md:text-3xl">
                    {job.title}
                  </h3>
                  <p className="text-sm font-bold text-brand-deep">{job.division}</p>
                  <p className="text-sm text-ink-dim">{job.location}</p>

                  <div className="flex items-center gap-4">
                    <span className="rounded-full border border-line px-4 py-2 text-xs font-semibold text-ink-dim">
                      {job.type}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation() // the row's own click would open it a second time
                        setApplyingTo(job)
                      }}
                      aria-label={`Apply for ${job.title}`}
                      className="brand-gradient inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-paper"
                    >
                      Apply
                      <span className="transition-transform duration-500 group-hover:translate-x-1">&#8594;</span>
                    </button>
                  </div>
                </Row>
                </div>
              </Reveal>
            ))}
        </div>
      </Section>

      {applyingTo && jobsState.status === 'ready' && (
        <ApplyModal job={applyingTo} currencies={jobsState.currencies} onClose={() => setApplyingTo(null)} />
      )}

      {/* Why work here */}
      <Section className="bg-paper-soft">
        <Reveal>
          <SectionHeading eyebrow="Life at Dynamic Delta">
            We look after <span className="text-brand-deep italic">our own</span>
          </SectionHeading>
        </Reveal>

        <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {benefits.map((benefit, i) => (
            <Reveal
              key={benefit.title}
              delay={i * 90}
              direction={i % 2 === 0 ? 'left' : 'right'}
              className="card p-8"
            >
              <NumberedCard index={i + 1} {...benefit} />
            </Reveal>
          ))}
        </div>
      </Section>
    </>
  )
}

export default Careers
