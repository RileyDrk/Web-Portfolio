import Reveal from "../components/Reveal"
import { Section, SectionHeading } from "../components/Section"
import { organizations } from "../data/organizations"
import { sections } from "../data/site"

export default function Organizations() {
  return (
    <Section id="organizations" bordered>
      <SectionHeading {...sections.organizations} />

      <div className="grid md:grid-cols-3 gap-12 lg:gap-16">
        {organizations.map((organization) => (
          <Reveal key={organization.name} className="border-t-2 border-[var(--accent-fill)] pt-6">
            <article>
              <h3 className="type-item text-theme">{organization.name}</h3>
              <p className="mono text-sm font-semibold accent mt-2 mb-4">{organization.role}</p>
              <p className="text-muted leading-relaxed">{organization.description}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}
