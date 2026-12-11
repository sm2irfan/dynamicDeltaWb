import Reveal from '../components/Reveal'
import TextSpotlight from '../components/TextSpotlight'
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
              {/* Portrait — animated ring (echoes the spinning ring in the logo):
                    · soft red glow behind
                    · an outer dashed orbit turning slowly backwards, carrying a red dot
                    · a red gradient ring turning slowly around the photo
                    · the round photo inside a thin white edge
                    · name & title centred below
                  Motion stops for visitors who prefer reduced motion (see index.css). */}
              <Reveal direction={i % 2 === 0 ? 'left' : 'right'} className={i % 2 === 1 ? 'lg:order-last' : ''}>
                <figure className="group mx-auto w-full max-w-sm text-center lg:sticky lg:top-32">
                  <div className="relative mx-auto aspect-square w-[85%]">
                    {/* Glow */}
                    <div aria-hidden="true" className="absolute inset-6 rounded-full bg-brand/30 blur-3xl transition-opacity duration-700 group-hover:opacity-80" />

                    {/* Outer orbit with a travelling dot */}
                    <div aria-hidden="true" className="leader-orbit absolute -inset-5 rounded-full border border-dashed border-brand/35">
                      <span className="absolute top-1/2 -right-[5px] h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-brand shadow-[0_0_10px_var(--color-brand)]" />
                    </div>

                    {/* Turning gradient ring */}
                    <div
                      aria-hidden="true"
                      className="leader-ring absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,var(--color-brand-deep),var(--color-brand-lit),transparent_38%,transparent_50%,var(--color-brand),var(--color-brand-deep))]"
                    />

                    {/* Photo with a thin white edge */}
                    <div className="absolute inset-[7px] rounded-full bg-surface p-[5px] shadow-[0_20px_50px_-20px_rgba(23,20,15,0.5)]">
                      <img
                        src={leader.photo}
                        alt={`${leader.name}, ${leader.role}`}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full rounded-full object-cover object-[50%_22%] transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
                      />
                    </div>
                  </div>

                  <figcaption className="mt-10">
                    <p className="display text-xl md:text-2xl">{leader.name}</p>
                    <span aria-hidden="true" className="brand-gradient mx-auto mt-3 block h-1 w-10 rounded-full" />
                    <p className="mt-3 text-xs font-bold tracking-[0.14em] text-brand-deep uppercase">{leader.role}</p>
                  </figcaption>
                </figure>
              </Reveal>

              {/* Message */}
              <Reveal delay={120} className="flex flex-col">
                <Eyebrow>{leader.eyebrow}</Eyebrow>
                <TextSpotlight>
                  <blockquote className="display mt-8 text-2xl leading-tight md:text-4xl">
                    <span className="text-brand-deep">&ldquo;</span>
                    {leader.quote}
                    <span className="text-brand-deep">&rdquo;</span>
                  </blockquote>
                </TextSpotlight>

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
