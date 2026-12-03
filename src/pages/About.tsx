import Reveal from '../components/Reveal'
import { Button, Eyebrow, PageHero, Section, SectionHeading, Stat } from '../components/ui'
import { NumberedCard, Row } from '../components/cards'
import { leadership, stats, values } from '../data/site'

const timeline = [
  {
    year: '2005',
    title: 'Founded in Dubai',
    body: 'Dynamic Delta Group is established under the leadership of Mr. Abdullah Mohammad Abdalla, trading as a specialist electromechanical contractor.',
  },
  {
    year: '2011',
    title: 'Power & Automation',
    body: 'The group extends into high-voltage transmission, LV switchgear manufacturing and PLC/SCADA control systems.',
  },
  {
    year: '2016',
    title: 'Turnkey Delivery',
    body: 'Interiors, fit-out and landscaping divisions bring complete turnkey packages under a single contract.',
  },
  {
    year: '2020',
    title: 'Lifecycle Services',
    body: 'Facilities management is launched, carrying our accountability well beyond project handover.',
  },
  {
    year: 'Today',
    title: 'Seven Divisions',
    body: 'A diversified engineering group serving industrial, commercial and residential clients across the Gulf region.',
  },
]

function About() {
  return (
    <>
      <PageHero
        eyebrow="About the Group"
        title="Twenty years in the making."
        lead="From a single electromechanical contractor to a seven-division engineering group serving the Emirates."
        image="https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=2400&q=80"
      />

      {/* Leadership messages — Chairman, then Managing Director (photo sides alternate) */}
      <Section>
        <Reveal>
          <SectionHeading eyebrow="Leadership">
            A word from <span className="text-brand-deep italic">our leaders</span>
          </SectionHeading>
        </Reveal>

        <div className="mt-16 space-y-20 md:space-y-24">
          {leadership.map((leader, i) => (
            <article
              key={leader.id}
              // Photo column is exactly the photo's width (24rem) on whichever side it sits;
              // the message takes all the rest — no empty space around the photo
              className={`grid items-start gap-12 lg:gap-16 ${
                i % 2 === 0 ? 'lg:grid-cols-[24rem_minmax(0,1fr)]' : 'lg:grid-cols-[minmax(0,1fr)_24rem]'
              }`}
            >
              {/* Portrait: name & role over the photo, a red accent block offset behind it */}
              <Reveal direction={i % 2 === 0 ? 'left' : 'right'} className={i % 2 === 1 ? 'lg:order-last' : ''}>
                <div className="relative mx-auto w-full max-w-sm lg:sticky lg:top-32">
                  <div
                    aria-hidden="true"
                    className={`brand-gradient absolute inset-0 rounded-3xl opacity-90 ${
                      i % 2 === 0 ? 'translate-x-4 translate-y-4' : '-translate-x-4 translate-y-4'
                    }`}
                  />
                  <figure className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-paper-soft shadow-2xl">
                    <img
                      src={leader.photo}
                      alt={`${leader.name}, ${leader.role}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-top"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
                    <figcaption className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                      <p className="display text-xl text-paper md:text-2xl">{leader.name}</p>
                      <p className="mt-1 text-sm font-bold text-brand-lit">{leader.role}</p>
                    </figcaption>
                  </figure>
                </div>
              </Reveal>

              {/* Message */}
              <Reveal delay={120} className="flex flex-col">
                <Eyebrow>{leader.eyebrow}</Eyebrow>
                <blockquote className="display mt-8 text-2xl leading-tight md:text-4xl">
                  <span className="text-brand-deep">&ldquo;</span>
                  {leader.quote}
                  <span className="text-brand-deep">&rdquo;</span>
                </blockquote>

                <div className="mt-10 space-y-5 border-l-2 border-brand/40 pl-6 leading-relaxed text-ink-dim md:pl-8">
                  {leader.paragraphs.map((p, j) => (
                    <p key={j}>{p}</p>
                  ))}
                  <p className="pt-2 text-ink">{leader.signOff}</p>
                </div>

                <div className="mt-8 flex items-center gap-4 pl-6 md:pl-8">
                  <span className="h-px w-10 bg-brand-deep" />
                  <div>
                    <p className="display text-lg tracking-wide uppercase">{leader.name}</p>
                    <p className="text-sm font-semibold text-brand-deep">{leader.role}</p>
                  </div>
                </div>
              </Reveal>
            </article>
          ))}
        </div>
      </Section>

      <Section className="bg-paper-soft">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {stats.map((stat, i) => (
            <Reveal
              key={stat.label}
              delay={i * 100}
              direction={i % 2 === 0 ? 'left' : 'right'}
              className="card p-5 sm:p-8"
            >
              <Stat {...stat} />
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Timeline */}
      <Section>
        <Reveal>
          <SectionHeading eyebrow="Our Trajectory">
            How the group <span className="text-brand-deep italic">grew</span>
          </SectionHeading>
        </Reveal>

        <div className="mt-20 space-y-4">
          {timeline.map((entry, i) => (
            <Reveal key={entry.year} delay={i * 80}>
              <Row className="md:grid-cols-[160px_1fr_2fr] md:gap-10">
                <span className="display text-3xl text-brand-deep md:text-4xl">{entry.year}</span>
                <h3 className="display text-2xl">{entry.title}</h3>
                <p className="leading-relaxed text-ink-dim">{entry.body}</p>
              </Row>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Values */}
      <Section className="bg-paper-soft">
        <Reveal>
          <SectionHeading eyebrow="Our Values">
            What we will <span className="text-brand-deep italic">not</span> compromise
          </SectionHeading>
        </Reveal>

        <div className="mt-16 grid gap-6 md:grid-cols-2">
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

        <Reveal delay={200} className="mt-16">
          <Button to="/contact">Work With Us</Button>
        </Reveal>
      </Section>
    </>
  )
}

export default About
