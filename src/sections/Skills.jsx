import { Code2, Layers, Wrench } from "lucide-react"
import Reveal from "../components/Reveal"
import { Section, SectionHeading } from "../components/Section"
import { sections } from "../data/site"
import { skillGroups } from "../data/skills"

const icons = {
  code: Code2,
  layers: Layers,
  wrench: Wrench,
}

export default function Skills() {
  return (
    <Section id="skills" bordered>
      <SectionHeading {...sections.skills} />

      <div className="grid md:grid-cols-3 gap-12 lg:gap-16">
        {skillGroups.map(({ title, icon, items }) => {
          const Icon = icons[icon]
          return (
            <Reveal key={title} className="border-t-2 border-[var(--accent-fill)] pt-6">
              <h3 className="type-item text-theme mb-4 flex items-center gap-2">
                {Icon && <Icon size={20} strokeWidth={1.8} className="text-[var(--accent)] shrink-0" aria-hidden />}
                {title}
              </h3>
              <ul className="space-y-2 text-muted">
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Reveal>
          )
        })}
      </div>
    </Section>
  )
}
