import { ArrowRight } from "lucide-react"
import ProjectCover from "./ProjectCover"
import ProjectLinks from "./ProjectLinks"
import TechTags from "./TechTags"
import { projectHref } from "../router/useRoute"

/** Large two-column layout for a featured project: image on one side, write-up on the other. */
export default function FeaturedProject({ project, flip = false }) {
  const href = projectHref(project.slug)

  return (
    <article className="project-card-hover group grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] rounded-[var(--radius-xl)] border-2 border-theme bg-surface dark:bg-surface-muted overflow-hidden">
      <a href={href} aria-label={`View ${project.title}`} className={`project-cover-link featured-cover ${flip ? "lg:order-2" : ""}`}>
        <ProjectCover project={project} />
      </a>

      <div className="flex flex-col p-8 md:p-12 min-w-0">
        {project.highlight && (
          <span className="mono self-start mb-4 text-[0.65rem] font-bold uppercase tracking-[0.18em] px-2 py-1 rounded-[var(--radius-sm)] border-2 border-theme bg-surface-muted text-muted whitespace-nowrap">
            {project.highlight}
          </span>
        )}
        <h3 className="type-section text-theme mb-2">
          <a href={href} className="hover:underline underline-offset-4">{project.title}</a>
        </h3>
        <p className="text-sm font-semibold text-[var(--accent)] mb-4">{project.subtitle}</p>
        <p className="text-muted text-lg leading-relaxed max-w-[60ch]">{project.description}</p>

        <TechTags tech={project.tech} interactive className="my-6" />

        <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-4">
          <a href={href} className="inline-flex items-center gap-2 text-sm font-semibold accent group/detail transition-[gap] duration-300 hover:gap-2.5">
            Read the write-up <ArrowRight size={16} className="transition-transform duration-300 group-hover/detail:translate-x-0.5" aria-hidden />
          </a>
          <ProjectLinks github={project.github} demo={project.demo} demoLabel={project.demoLabel} />
        </div>
      </div>
    </article>
  )
}
