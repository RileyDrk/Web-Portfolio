import { useState } from "react"
import { ArrowDown, ChevronLeft, ChevronRight, Download, Github } from "lucide-react"
import { about } from "../data/about"
import { heroPhotos } from "../data/heroPhotos"
import { hero, profile } from "../data/site"
import { resumeHref, resumeLinkProps } from "../lib/resume"

export default function Hero() {
  const [activePhoto, setActivePhoto] = useState(0)
  const hasMultiplePhotos = heroPhotos.length > 1
  const resumeLink = resumeHref()
  const showResume = Boolean(resumeLink && about.resume?.label)

  function changePhoto(direction) {
    setActivePhoto((current) => (current + direction + heroPhotos.length) % heroPhotos.length)
  }

  return (
    <section id="hero" className="photo-hero" aria-label="Introduction">
      <div className="photo-hero__intro">
        <div className="animate-fade-up">
          <p className="photo-hero__eyebrow">{hero.eyebrow}</p>
          <h1>{hero.greeting} <span>{profile.name}</span></h1>
          <p className="photo-hero__description">{hero.description}</p>
          <div className="photo-hero__actions">
            <a href="#projects" className="btn-primary-fill rounded-[var(--radius-lg)] px-5 py-3 text-[0.95rem]">
              View projects <ArrowDown size={17} strokeWidth={2} aria-hidden />
            </a>
            {showResume && (
              <a {...resumeLinkProps(resumeLink)} className="btn-soft-outline inline-flex items-center gap-2 rounded-[var(--radius-lg)] px-5 py-3 text-[0.95rem]">
                <Download size={17} strokeWidth={1.85} aria-hidden /> Resume
              </a>
            )}
            <a href={profile.github} target="_blank" rel="noopener noreferrer" className="btn-soft-outline inline-flex items-center gap-2 rounded-[var(--radius-lg)] px-5 py-3 text-[0.95rem]">
              <Github size={17} strokeWidth={1.85} aria-hidden /> GitHub<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>
      </div>

      <div
        className="photo-hero__roller"
        role="region"
        aria-label="Travel photos"
        aria-roledescription="carousel"
        tabIndex={0}
        onKeyDown={(event) => {
          if (!hasMultiplePhotos) return
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault()
            changePhoto(event.key === "ArrowLeft" ? -1 : 1)
          }
        }}
      >
        <div className="photo-hero__photos">
          {heroPhotos.map((photo, index) => (
            <div
              key={photo.src}
              aria-hidden={index !== activePhoto}
              className={`photo-hero__slide ${index === activePhoto ? "is-active" : ""}`}
            >
              <img
                src={photo.src}
                alt=""
                aria-hidden="true"
                className="photo-hero__blur"
                style={{ objectPosition: photo.position ?? "center" }}
                decoding="async"
              />
              <img
                src={photo.src}
                alt={photo.alt}
                className="photo-hero__photo"
                fetchPriority={index === 0 ? "high" : "auto"}
                loading={index === 0 ? "eager" : "lazy"}
                decoding="async"
              />
            </div>
          ))}
        </div>

        <div className="photo-hero__footer">
          <span className="photo-hero__caption">{hero.photoCaption}</span>
          {hasMultiplePhotos && (
            <div className="photo-hero__controls" aria-label="Photo controls">
              <button type="button" onClick={() => changePhoto(-1)} aria-label="Previous photo">
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <span aria-live="polite" aria-atomic="true">{activePhoto + 1} / {heroPhotos.length}</span>
              <button type="button" onClick={() => changePhoto(1)} aria-label="Next photo">
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
