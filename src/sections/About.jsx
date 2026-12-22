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

      <div className="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] gap-10 lg:gap-14 items-start">
        <Reveal delayMs={60}>
          <div className="rounded-[var(--radius-xl)] border-2 border-theme bg-surface dark:bg-surface-muted p-8 md:p-10 shadow-[var(--shadow-card)]">
            <div className="space-y-5 text-muted text-lg leading-relaxed">
              {about.paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            {about.highlights?.length > 0 && (
              <ul className="mt-8 space-y-3 text-muted border-t border-theme pt-8">
                {about.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex gap-3 before:content-[''] before:mt-2 before:w-2 before:h-2 before:rounded-[var(--radius-sm)] before:bg-[var(--accent)] before:opacity-90 before:shrink-0 before:border before:border-theme"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            )}

          </div>
        </Reveal>

        <Reveal delayMs={120}>
          <div className="rounded-[var(--radius-xl)] border-2 border-theme bg-surface dark:bg-surface-muted p-8 md:p-9 space-y-6">
            {about.facts.map(({ label, value }) => (
              <div key={label}>
                <p className="section-label mb-2 normal-case tracking-[0.18em] text-[0.68rem]">
                  {label}
                </p>
                <p className="text-theme font-medium leading-snug">{value}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </Section>
  )
}
