import { ArrowLeft } from "lucide-react"
import ProjectCard from "../components/ProjectCard"
import Reveal from "../components/Reveal"
import { projects } from "../data/projects"
import { projectsPage } from "../data/site"
import { goHome } from "../router/useRoute"

export default function ProjectsPage() {
  return (
    <article className="px-6 py-16 md:py-24">
      <div className="max-w-6xl mx-auto">
        <Reveal className="max-w-3xl mb-12">
          <button type="button" onClick={goHome} className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-[var(--accent)] transition-colors mb-12 cursor-pointer">
            <ArrowLeft size={18} strokeWidth={1.85} aria-hidden /> Back to home
          </button>
          <p className="section-label mb-2">{projectsPage.label}</p>
          <h1 className="type-page text-theme mb-4">{projectsPage.title}</h1>
          {projectsPage.intro && <p className="text-muted text-lg leading-relaxed">{projectsPage.intro}</p>}
        </Reveal>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6 lg:gap-8">
          {projects.map((project) => (
            <Reveal key={project.slug}><ProjectCard project={project} compact /></Reveal>
          ))}
        </div>
      </div>
    </article>
  )
}
