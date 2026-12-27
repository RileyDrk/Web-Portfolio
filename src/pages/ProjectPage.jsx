import { useMemo, useState } from "react"
import { ArrowLeft } from "lucide-react"
import Reveal from "../components/Reveal"
import PlayableGame from "../components/PlayableGame"
import ProjectLinks from "../components/ProjectLinks"
import ProjectScreenshotGallery from "../components/ProjectScreenshotGallery"
import TechTags from "../components/TechTags"
import { buildScreenshotFigures } from "../lib/projectImages"
import { goProjects } from "../router/useRoute"

export default function ProjectPage({ project }) {
  const figures = useMemo(
    () => buildScreenshotFigures(project.slug, project.screenshots ?? []),
    [project.slug, project.screenshots],
  )
  const [visibleCount, setVisibleCount] = useState(figures.length)
  const snippets = project.snippets ?? []

  return (
    <article className="px-6 py-16 md:py-24">
      <div className="max-w-4xl mx-auto">
        <Reveal>
          <button
            type="button"
            onClick={goProjects}
            className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-[var(--accent)] transition-colors mb-12 cursor-pointer"
          >
            <ArrowLeft size={18} strokeWidth={1.85} aria-hidden />
            Back to all projects
          </button>

          <h1 className="type-page text-theme mb-2">
            {project.title}
          </h1>
          <p className="text-lg font-semibold text-[var(--accent)] mb-6">{project.subtitle}</p>

          <TechTags tech={project.tech} className="mb-6" />

          <ProjectLinks
            github={project.github}
            demo={project.demo}
            demoLabel={project.demoLabel}
            className="mb-16"
          />
        </Reveal>

        <Reveal>
          <section className="mb-16">
            <h2 className="section-label mb-6">Overview</h2>
            <p className="text-muted text-lg leading-relaxed">{project.overview ?? project.description}</p>
          </section>
        </Reveal>

        {project.play && (
          <section className="mb-16">
            <h2 className="section-label mb-6">Play it here</h2>
            <PlayableGame key={project.slug} title={project.title} {...project.play} />
          </section>
        )}

        {project.contributions?.length > 0 && (
          <Reveal>
            <section className="mb-16">
              <h2 className="section-label mb-6">What I built</h2>
              <div className="grid md:grid-cols-2 gap-12 lg:gap-x-16">
                {project.contributions.map(({ title, body }) => (
                  <div key={title} className="border-t-2 border-[var(--accent-fill)] pt-6">
                    <h3 className="type-item text-theme mb-2">{title}</h3>
                    <p className="text-muted leading-relaxed">{body}</p>
                  </div>
                ))}
              </div>
            </section>
          </Reveal>
        )}

        {figures.length > 0 ? (
          <Reveal>
            <section className="mb-16">
              <h2 className="section-label mb-6">Screenshots</h2>
              <ProjectScreenshotGallery
                key={project.slug}
                figures={figures}
                onVisibleChange={setVisibleCount}
              />
              {visibleCount === 0 ? (
                <p className="text-muted text-sm leading-relaxed rounded-[var(--radius-lg)] border-2 border-dashed border-theme px-5 py-4 bg-surface-muted">
                  Screenshots are temporarily unavailable. Please try again later.
                </p>
              ) : null}
            </section>
          </Reveal>
        ) : null}

        {snippets.length > 0 && (
          <Reveal>
            <section>
              <h2 className="section-label mb-6">Code snippets</h2>
              <div className="space-y-8">
                {snippets.map((snippet) => (
                  <div key={snippet.title}>
                    <h3 className="text-lg font-bold text-theme mb-2">{snippet.title}</h3>
                    {snippet.caption && (
                      <p className="text-muted text-sm mb-4 leading-relaxed">{snippet.caption}</p>
                    )}
                    <pre className="code-snippet">
                      <code className={`language-${snippet.language ?? "text"}`}>{snippet.code}</code>
                    </pre>
                  </div>
                ))}
              </div>
            </section>
          </Reveal>
        )}
      </div>
    </article>
  )
}
