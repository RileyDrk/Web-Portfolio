import { useState } from "react"
import { projectIcon } from "../lib/projectIcons"
import { resolveScreenshotSrc } from "../lib/projectImages"

/** Uses a configured cover or first screenshot, with an illustrated fallback. */
export default function ProjectCover({ project }) {
  const shot = project.cover ?? project.screenshots?.[0]
  const src = shot?.src ? resolveScreenshotSrc(shot.src) : null
  const [failedSrc, setFailedSrc] = useState(null)
  const theme = projectIcon(project.icon)
  const Icon = theme.initials ? null : (theme.coverIcon ?? theme.Icon)

  return (
    <div className="project-cover">
      {src && src !== failedSrc ? (
        <img
          src={src}
          alt={shot.alt ?? `${project.title} preview`}
          width={800}
          height={450}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src)}
          className="project-cover__image"
        />
      ) : (
        <div className="project-cover__illustration" aria-hidden="true">
          <div className="project-cover__orbit" />
          <div className="project-cover__symbol">
            {Icon ? <Icon size={76} strokeWidth={1.4} /> : <span className="project-cover__initials">{theme.initials}</span>}
          </div>
          <span className="project-cover__label">{theme.label}</span>
          <span className="project-cover__dots"><i /><i /><i /></span>
        </div>
      )}
    </div>
  )
}
