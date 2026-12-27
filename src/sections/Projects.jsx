import { ArrowRight } from "lucide-react"
import { featuredProjects, otherProjects } from "../data/projects"
import FeaturedProject from "../components/FeaturedProject"
import Reveal from "../components/Reveal"
import ProjectCard from "../components/ProjectCard"
import { Section, SectionHeading } from "../components/Section"
import { sections } from "../data/site"
import { projectsHref } from "../router/useRoute"

export default function Projects() {
  return (
    <Section id="projects">
      <SectionHeading {...sections.projects} />

      <div className="space-y-6 lg:space-y-8">
        {featuredProjects.map((project, index) => (
          <Reveal key={project.slug}>
            <FeaturedProject project={project} flip={index % 2 === 1} />
          </Reveal>
        ))}
      </div>

      {otherProjects.length > 0 && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4 mt-16 mb-6">
            <h3 className="type-item text-theme">More projects</h3>
            <a href={projectsHref()} className="btn-soft-outline inline-flex items-center gap-2 rounded-[var(--radius-lg)] px-4 py-2 text-sm">
              All projects <ArrowRight size={16} aria-hidden />
            </a>
          </div>
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6 lg:gap-8">
            {otherProjects.map((project) => (
              <Reveal key={project.slug}><ProjectCard project={project} compact /></Reveal>
            ))}
          </div>
        </>
      )}
    </Section>
  )
}
