import Reveal from "../components/Reveal"
import { Section, SectionHeading } from "../components/Section"
import { about } from "../data/about"
import { sections } from "../data/site"

export default function About() {
  return (
    <Section id="about" bordered>
      <SectionHeading {...sections.about}>
        <p className="text-lg text-[var(--accent)] font-medium">{about.tagline}</p>
      </SectionHeading>

      <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)] gap-12 lg:gap-16 items-start">
        <Reveal className="max-w-[65ch]">
          <div className="space-y-4 text-muted text-lg leading-relaxed">
            {about.paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          {about.highlights?.length > 0 && (
            <ul className="mt-8 space-y-2 text-muted">
              {about.highlights.map((item) => (
                <li
                  key={item}
                  className="flex gap-3 before:content-[''] before:mt-[0.6em] before:w-2 before:h-2 before:rounded-[2px] before:bg-[var(--accent-fill)] before:shrink-0"
                >
                  {item}
                </li>
              ))}
            </ul>
          )}
        </Reveal>

        <Reveal>
          <dl className="space-y-6 border-l-2 border-[var(--border-section)] pl-8">
            {about.facts.map(({ label, value }) => (
              <div key={label}>
                <dt className="section-label mb-1">{label}</dt>
                <dd className="text-theme font-medium leading-snug">{value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </Section>
  )
}
