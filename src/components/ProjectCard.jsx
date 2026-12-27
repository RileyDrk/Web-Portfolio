import { ArrowRight } from "lucide-react"
import ProjectLinks from "./ProjectLinks"
import ProjectCover from "./ProjectCover"
import TechTags from "./TechTags"
import { projectHref } from "../router/useRoute"

export default function ProjectCard({ project, compact = false }) {
  const href = projectHref(project.slug)

  return (
    <article className="project-card-hover group relative flex flex-col rounded-[var(--radius-xl)] border-2 border-theme bg-surface dark:bg-surface-muted overflow-hidden h-full">
      <a href={href} aria-label={`View ${project.title}`} className="project-cover-link">
        <ProjectCover project={project} />
      </a>

      <div className="flex flex-col flex-1 p-6 md:p-8 min-w-0">
        {project.highlight && (
          <span className="mono self-start mb-4 text-[0.65rem] font-bold uppercase tracking-[0.18em] px-2 py-1 rounded-[var(--radius-sm)] border-2 border-theme bg-surface-muted text-muted whitespace-nowrap">
            {project.highlight}
          </span>
        )}

        <h3 className="type-item text-theme mb-2">
          <a href={href} className="hover:underline underline-offset-4">{project.title}</a>
        </h3>
        <p className="text-sm font-semibold text-[var(--accent)] mb-4">{project.subtitle}</p>
        <p className={`text-muted leading-relaxed ${compact ? "text-sm" : ""}`}>{project.description}</p>

        <TechTags tech={project.tech} interactive className="my-6" />

        <a href={href} className="inline-flex items-center gap-2 text-sm font-semibold accent mb-4 group/detail transition-[gap] duration-300 hover:gap-2.5">
          View project page <ArrowRight size={16} className="transition-transform duration-300 group-hover/detail:translate-x-0.5" aria-hidden />
        </a>
        <ProjectLinks github={project.github} demo={project.demo} demoLabel={project.demoLabel} className="mt-auto pt-2" />
      </div>
    </article>
  )
}
