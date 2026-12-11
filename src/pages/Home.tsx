import { useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import HeroVideo from '../components/HeroVideo'
import PipeRoute from '../components/PipeRoute'
import CircuitTraces from '../components/CircuitTraces'
import TextSpotlight from '../components/TextSpotlight'
import { Button, Eyebrow, Marquee, Section, SectionHeading, Stat } from '../components/ui'
import { NumberedCard, ProjectMedia } from '../components/cards'
import { capabilities, company, services, stats, values } from '../data/site'
import { useProjects } from '../hooks/useProjects'
import { useHomeHero } from '../lib/siteApi'
import { cssVars } from '../lib/utils'
import { useParallax } from '../hooks/useParallax'

/* -------------------------------- Hero --------------------------------- */

const HERO_LINES = [
  { delay: 350, content: <>Engineering</> },
  {
    delay: 470,
    content: (
      <>
        <span className="text-brand-deep italic">the</span> standard
      </>
    ),
  },
  { delay: 590, content: <>for the Emirates.</> },
]

function Hero() {
  const parallaxRef = useParallax<HTMLDivElement>(40)
  // Background picture chosen in the admin page ("Home page" tab); null while undecided
  const heroImage = useHomeHero()
  // Which picture has finished loading — so a newly chosen one also fades in instead of popping
  const [loadedHero, setLoadedHero] = useState<string | null>(null)

  return (
    // Screen height minus the capabilities ticker below (70px = 4.375rem: py-6 + text-sm + borders),
    // so hero + ticker together fill exactly the first view
    <section className="relative flex min-h-[calc(100svh-4.375rem)] items-center overflow-hidden">
      <div className="absolute inset-0">
        <div ref={parallaxRef} className="absolute -inset-y-12 inset-x-0">
          {heroImage && (
            // Phones load the ~1200px version, larger screens the ~2400px one; fades in once loaded
            <img
              key={heroImage.full}
              src={heroImage.full}
              srcSet={`${heroImage.medium} 1200w, ${heroImage.full} 2400w`}
              sizes="100vw"
              alt=""
              fetchPriority="high"
              onLoad={() => setLoadedHero(heroImage.full)}
              className={`ken-burns h-full w-full object-cover transition-opacity duration-700 ${
                loadedHero === heroImage.full ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </div>
        {/* Light wash: solid behind the text on the left, fading out so the photo shows on the right */}
        <div className="absolute inset-0 bg-gradient-to-r from-paper/95 via-paper/75 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-paper/80 via-transparent to-paper/30" />

        {/* MEP / electrical layer (above the photo, below the content): blueprint grid,
            and circuit traces with travelling current pulses — tablet and up */}
        <div className="blueprint-lines absolute inset-0" />
        <CircuitTraces className="absolute inset-0 hidden h-full w-full md:block" />
      </div>

      {/* Drifting gold glow for bold-corporate depth */}
      <div className="drift pointer-events-none absolute -top-32 right-[-10%] h-[36rem] w-[36rem] rounded-full brand-glow blur-3xl" />

      {/* Laptop & desktop in landscape (lg:landscape — ≥1024px wide and wider than tall):
          two columns — text on the left, a large video window on the right, vertically
          centred beside the headline — sized so everything fits in the first view.
          Portrait screens (e.g. iPad Pro held upright) and phones: one column, video under
          the buttons; on tablets the video is wider (md:max-w-2xl) to fill the tall screen. */}
      <div className="relative mx-auto w-full max-w-[88rem] px-6 pt-32 pb-24 md:px-10 lg:landscape:grid lg:landscape:grid-cols-[minmax(0,1fr)_auto] lg:landscape:items-center lg:landscape:gap-12 lg:landscape:pb-10">
        <div>
          <div className="rise" style={cssVars({ '--rise-delay': '200ms' })}>
            <span className="eyebrow">
              Established {company.founded} · Dubai, UAE
            </span>
          </div>

          {/* Headline size on lg+ (video beside it): limited by the width left of the video.
              Its longest line ("for the Emirts.") is ≈ 9 × the font size wide, so
                font = (container width − 8rem padding & gap − VIDEO_WIDTH) / 9.2
              and never taller than the height allows ((100vh − 34rem) / 3.12).
              Between 3rem and 9rem. If VIDEO_WIDTH below changes, change it here too. */}
          {/* Round red spotlight following the mouse over the headline (white letters inside) */}
          <TextSpotlight>
            <h1 className="display mt-8 text-4xl text-ink sm:text-6xl md:text-8xl lg:landscape:mt-6 lg:landscape:text-[length:clamp(3rem,min(calc((min(100vw,88rem)_-_8rem_-_min(50rem,80vh,calc(min(100vw,88rem)_-_40rem)))_/_9.2),calc((100vh_-_34rem)_/_3.12)),9rem)]">
              {HERO_LINES.map((line, i) => (
                <span key={i} className="rise" style={cssVars({ '--rise-delay': `${line.delay}ms` })}>
                  <span>{line.content}</span>
                </span>
              ))}
            </h1>
          </TextSpotlight>

          <div className="reveal is-visible mt-10 max-w-lg lg:landscape:mt-8" style={{ transitionDelay: '900ms' }}>
            <p className="text-lg leading-relaxed text-ink-dim">
              Two decades of electromechanical, automation and turnkey MEP delivery across the Gulf —
              built on the promise of{' '}
              <span className="font-semibold text-ink">
                quality you deserve, and dependability you can count on.
              </span>
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <Button to="/projects">View Our Work</Button>
              <Button to="/contact" variant="ghost">
                Start a Project
              </Button>
            </div>
          </div>
        </div>

        {/* VIDEO_WIDTH: min(50rem, 80vh, container − 40rem) — at most 800px and 80% of the
            screen height, and always leaving the text column at least 32rem (512px) so the
            paragraph and both buttons fit on one row (40rem = 32rem text + 8rem padding & gap). */}
        <div
          className="reveal is-visible mt-12 w-full max-w-xl md:max-w-2xl lg:landscape:mt-0 lg:landscape:w-[min(50rem,80vh,calc(min(100vw,88rem)_-_40rem))] lg:landscape:max-w-none"
          style={{ transitionDelay: '1100ms' }}
        >
          <HeroVideo />
        </div>
      </div>
    </section>
  )
}

/* ------------------------------ Introduction ---------------------------- */

function Intro() {
  return (
    // Blueprint grid behind; `isolate` lets the pipe route sit between background and content
    <Section className="blueprint relative isolate overflow-hidden">
      <PipeRoute variant="snake" className="absolute inset-0 -z-10 h-full w-full opacity-80" />
      {/* data-pipe-grid: the pipe threads between these two columns */}
      <div data-pipe-grid className="grid gap-16 pb-10 lg:grid-cols-2 lg:gap-24 lg:pb-16">
        <Reveal>
          <SectionHeading eyebrow="Who We Are">
            A single group,
            <br />
            <span className="text-brand-deep italic">seven</span> disciplines.
          </SectionHeading>
        </Reveal>

        <Reveal delay={120} className="flex flex-col justify-center">
          <p className="text-lg leading-relaxed text-ink-dim">
            Dynamic Delta Group was established in {company.founded} in the Emirate of Dubai under
            the leadership of Mr. {company.chairman}. What began as an electromechanical contractor
            now spans automation, power, LPG, interiors, facilities management and landscaping.
          </p>
          <p className="mt-6 leading-relaxed text-ink-dim">
            One contract. One accountable team. Every discipline delivered in-house — which is why
            our programmes hold their dates and our clients keep returning.
          </p>
          <Link
            to="/about"
            className="group mt-8 inline-flex w-fit items-center gap-3 text-sm font-bold text-brand-deep"
          >
            The Full Story
            <span className="inline-block h-px w-10 bg-brand-deep transition-all duration-500 group-hover:w-16" />
          </Link>
        </Reveal>
      </div>
    </Section>
  )
}

/* ------------------------------ Numbers band ----------------------------- */

/** The headline numbers on a dark band (colours flip via .section-dark in index.css). */
function StatsBand() {
  return (
    <Section className="section-dark !py-20 md:!py-24">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <Reveal>
          <Eyebrow>By the Numbers</Eyebrow>
          <TextSpotlight>
            <p className="display mt-6 text-2xl md:text-4xl">
              Two decades of <span className="text-brand-deep italic">delivery</span>.
            </p>
          </TextSpotlight>
        </Reveal>
        <Reveal delay={120}>
          <p className="max-w-sm text-sm leading-relaxed text-ink-dim">
            Every figure is a commissioned system, a handed-over building, a client who came back.
          </p>
        </Reveal>
      </div>

      <div className="mt-14 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
        {stats.map((stat, i) => (
          <Reveal
            key={stat.label}
            delay={i * 100}
            direction={i % 2 === 0 ? 'left' : 'right'}
            className="card p-5 sm:p-8 md:p-10"
          >
            <Stat {...stat} />
          </Reveal>
        ))}
      </div>
    </Section>
  )
}

/* ------------------------------- Services ------------------------------- */

/**
 * An editorial index of divisions. Hovering a row lifts the matching
 * photograph into the sticky frame beside it — the site's signature move.
 */
function ServicesIndex() {
  const [active, setActive] = useState(0)

  return (
    <Section className="bg-paper-soft">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <Reveal>
          <SectionHeading eyebrow="What We Do">
            Capabilities <span className="text-brand-deep italic">in full</span>
          </SectionHeading>
        </Reveal>
        <Reveal delay={120}>
          <Button to="/services" variant="ghost">
            All Services
          </Button>
        </Reveal>
      </div>

      <div className="mt-20 grid gap-16 lg:grid-cols-[1fr_0.8fr]">
        <div className="space-y-3">
          {services.map((service, i) => {
            const isActive = active === i
            return (
              <Reveal key={service.id} delay={i * 60}>
                <Link
                  to="/services"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  className={`group flex items-center gap-6 rounded-2xl border px-6 py-6 transition-all duration-400 md:gap-10 ${
                    isActive
                      ? 'border-brand bg-surface shadow-lg'
                      : 'border-transparent hover:border-line hover:bg-surface/60'
                  }`}
                >
                  <span
                    className={`text-sm font-bold transition-colors duration-300 ${
                      isActive ? 'text-brand-deep' : 'text-ink-dim'
                    }`}
                  >
                    {service.index}
                  </span>

                  <span
                    className={`display flex-1 text-2xl transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] md:text-4xl ${
                      isActive ? 'translate-x-2 text-brand-deep' : 'text-ink'
                    }`}
                  >
                    {service.title}
                  </span>

                  <span
                    className={`text-lg transition-all duration-500 ${
                      isActive ? 'translate-x-0 text-brand-deep opacity-100' : '-translate-x-3 opacity-0'
                    }`}
                  >
                    &#8594;
                  </span>
                </Link>
              </Reveal>
            )
          })}
        </div>

        {/* Sticky frame cross-fading to whichever row is hovered */}
        <Reveal delay={150} className="hidden lg:block">
          <div className="sticky top-32 aspect-[4/5] overflow-hidden rounded-3xl shadow-2xl">
            {services.map((service, i) => (
              <img
                key={service.id}
                src={service.image}
                alt={service.title}
                loading="lazy"
                className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  active === i ? 'scale-100 opacity-100' : 'scale-105 opacity-0'
                }`}
              />
            ))}
            <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-8">
              <p className="text-sm leading-relaxed text-paper/85">{services[active].summary}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  )
}

/* ------------------------------- Projects ------------------------------- */

function FeaturedProjects() {
  // Projects marked "On Home" in the admin page (first 4); built-in ones if the API is unreachable
  const projectsState = useProjects()
  const featured =
    projectsState.status === 'ready' ? projectsState.projects.filter((p) => p.showOnHome !== false).slice(0, 4) : []

  // While loading, keep the grid's shape with placeholder tiles
  const count = projectsState.status === 'loading' ? 4 : featured.length
  const layout = BENTO[Math.min(Math.max(count, 1), 4) as 1 | 2 | 3 | 4]

  return (
    <Section className="blueprint relative isolate overflow-hidden">
      <PipeRoute variant="b" className="absolute inset-0 -z-10 h-full w-full opacity-70" />

      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <Reveal>
          <SectionHeading eyebrow="Selected Work">
            Delivered <span className="text-brand-deep italic">across</span> the Gulf
          </SectionHeading>
        </Reveal>
        <Reveal delay={120}>
          <Button to="/projects" variant="ghost">
            All Projects
          </Button>
        </Reveal>
      </div>

      {/* Magazine (bento) grid on large screens: one big feature, the rest around it.
          Phones & tablets: regular 4:3 cards, one or two per row. */}
      {count > 0 && (
        <div className={`mt-16 grid gap-5 sm:grid-cols-2 lg:h-[clamp(34rem,72vh,46rem)] lg:grid-rows-2 lg:gap-6 ${layout.grid}`}>
          {projectsState.status === 'loading'
            ? layout.cells.map((cell, i) => (
                <div key={i} className={`aspect-[4/3] animate-pulse rounded-3xl bg-paper-soft lg:aspect-auto ${cell}`} />
              ))
            : featured.map((project, i) => (
                <Reveal key={project.id} delay={i * 110} className={`lg:h-full ${layout.cells[i]}`}>
                  <Link to="/projects" className="group block h-full">
                    <ProjectMedia project={project} shape="aspect-[4/3] lg:aspect-auto lg:h-full">
                      {/* Caption over the photo */}
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-ink/85 via-ink/35 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                        <h3
                          className={`display text-paper transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-translate-y-1 ${
                            i === 0 ? 'text-2xl md:text-4xl' : 'text-xl md:text-2xl'
                          }`}
                        >
                          {project.title}
                        </h3>
                        <p className="mt-2 text-sm text-paper/75">
                          {project.location}
                          {project.year ? ` · ${project.year}` : ''}
                        </p>
                        <p className="mt-3 text-xs font-bold tracking-[0.14em] text-brand-lit uppercase">{project.scope}</p>
                      </div>
                      {/* Arrow that appears on hover */}
                      <span className="brand-gradient absolute top-6 right-6 flex h-11 w-11 translate-y-1 items-center justify-center rounded-full text-paper opacity-0 shadow-lg transition-all duration-500 ease-[var(--ease-out-expo)] group-hover:translate-y-0 group-hover:opacity-100">
                        &#8599;
                      </span>
                    </ProjectMedia>
                  </Link>
                </Reveal>
              ))}
        </div>
      )}
    </Section>
  )
}

/**
 * Bento layouts for "Selected Work" on large screens, by number of projects (1–4):
 * the grid's columns and each tile's placement. Two rows tall in total.
 *   4: [ BIG BIG | s1 | TALL ]
 *      [ BIG BIG | s2 | TALL ]
 */
const BENTO: Record<1 | 2 | 3 | 4, { grid: string; cells: string[] }> = {
  1: { grid: 'lg:grid-cols-1', cells: ['lg:row-span-2'] },
  2: { grid: 'lg:grid-cols-2', cells: ['lg:row-span-2', 'lg:row-span-2'] },
  3: { grid: 'lg:grid-cols-3', cells: ['lg:col-span-2 lg:row-span-2', 'lg:col-start-3', 'lg:col-start-3'] },
  4: {
    grid: 'lg:grid-cols-4',
    cells: [
      'lg:col-span-2 lg:row-span-2',
      'lg:col-start-3 lg:row-start-1',
      'lg:col-start-3 lg:row-start-2',
      'lg:col-start-4 lg:row-start-1 lg:row-span-2',
    ],
  },
}

/* -------------------------------- Values -------------------------------- */

function Values() {
  return (
    // Dark contrast section — colours flip via .section-dark (index.css)
    <Section className="section-dark">
      <div className="grid gap-16 lg:grid-cols-[0.9fr_1.1fr] lg:gap-24">
        <Reveal className="lg:sticky lg:top-32 lg:h-fit">
          <SectionHeading eyebrow="Why Dynamic Delta">
            The standards
            <br />
            we <span className="text-brand-deep italic">refuse</span>
            <br />
            to lower.
          </SectionHeading>
          <p className="mt-8 max-w-sm leading-relaxed text-ink-dim">
            Reputation in this industry is built one commissioned system at a time — and lost in a
            single shortcut. We have never taken one.
          </p>
        </Reveal>

        <div className="grid gap-6 sm:grid-cols-2">
          {values.map((value, i) => (
            <Reveal
              key={value.title}
              delay={i * 90}
              direction={i % 2 === 0 ? 'left' : 'right'}
              className="card p-8 md:p-10"
            >
              <NumberedCard index={i + 1} {...value} />
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  )
}

/* ---------------------------------- CTA --------------------------------- */

function CallToAction() {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
        <div className="brand-gradient relative overflow-hidden rounded-[2.5rem] px-6 py-24 text-center shadow-2xl md:px-16 md:py-32">
          <div className="drift pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-ink/10 blur-3xl" />
          <Reveal>
            <p className="eyebrow mx-auto justify-center border-paper/30 bg-paper/15 text-paper">
              Let&rsquo;s Build
            </p>
            {/* On the red banner the spotlight is dark, so it stands out */}
            <TextSpotlight tone="dark">
              <h2 className="display mx-auto mt-8 max-w-4xl text-3xl text-paper sm:text-5xl md:text-7xl">
                Tell us what you need <span className="italic">engineered.</span>
              </h2>
            </TextSpotlight>
            <p className="mx-auto mt-8 max-w-xl leading-relaxed text-paper/85">
              From a single system to a full turnkey package — our engineers will scope it, price it
              honestly, and deliver it on the date we promised.
            </p>
            <div className="mt-12 flex flex-wrap justify-center gap-4">
              <Link
                to="/contact"
                className="group inline-flex items-center gap-3 rounded-full bg-ink px-8 py-4 text-sm font-bold text-paper shadow-xl transition-transform duration-300 hover:-translate-y-0.5"
              >
                Request a Consultation
                <span className="transition-transform duration-400 group-hover:translate-x-1">&#8594;</span>
              </Link>
              <Link
                to="/services"
                className="inline-flex items-center gap-3 rounded-full border-2 border-paper/40 px-8 py-4 text-sm font-bold text-paper transition-colors duration-300 hover:border-paper"
              >
                Explore Capabilities
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

/* --------------------------------- Page --------------------------------- */

function Home() {
  return (
    <>
      <Hero />
      <Marquee items={capabilities} />
      <Intro />
      <StatsBand />
      <ServicesIndex />
      <FeaturedProjects />
      <Values />
      <CallToAction />
    </>
  )
}

export default Home
