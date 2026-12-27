import { useState } from "react"
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, Github } from "lucide-react"
import PhotoLightbox from "../components/PhotoLightbox"
import { photos } from "../data/photos"
import { hero, profile } from "../data/site"
import { photosHref } from "../router/useRoute"

export default function Hero() {
  const [active, setActive] = useState(0)
  const [openPhoto, setOpenPhoto] = useState(null)
  const photo = photos[active]
  const hasMultiple = photos.length > 1

  function step(direction) {
    setActive((current) => (current + direction + photos.length) % photos.length)
  }

  return (
    <section id="hero" className="photo-hero" aria-label="Introduction">
      <div className="photo-hero__intro animate-fade-up">
        {hero.prompt && <p className="photo-hero__prompt" aria-hidden="true">{hero.prompt}</p>}
        <h1><span>{profile.name}<span className="terminal-cursor" aria-hidden="true" /></span></h1>
        <p className="photo-hero__eyebrow">{hero.eyebrow}</p>
        <p className="photo-hero__description">{hero.description}</p>
        <div className="photo-hero__actions">
          <a href="#projects" className="btn-primary-fill rounded-[var(--radius-lg)] px-5 py-3 text-[0.95rem]">
            View projects <ArrowDown size={17} strokeWidth={2} aria-hidden />
          </a>
          <a href={profile.github} target="_blank" rel="noopener noreferrer" className="btn-soft-outline inline-flex items-center gap-2 rounded-[var(--radius-lg)] px-5 py-3 text-[0.95rem]">
            <Github size={17} strokeWidth={1.85} aria-hidden /> GitHub<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </div>

      {photo && (
        <div
          className="photo-stage"
          role="region"
          aria-roledescription="carousel"
          aria-label="Photos"
          tabIndex={0}
          onKeyDown={(event) => {
            if (!hasMultiple) return
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault()
              step(event.key === "ArrowLeft" ? -1 : 1)
            }
          }}
        >
          <div className="photo-stage__header">
            <p className="section-label">ls ~/photos</p>
            <div className="photo-stage__tools">
              <span className="photo-stage__caption mono" aria-live="polite">
                {photo.place || photo.file}
                {hasMultiple && <span className="photo-stage__count"> {active + 1}/{photos.length}</span>}
              </span>
              {hasMultiple && (
                <>
                  <button type="button" onClick={() => step(-1)} aria-label="Previous photo"><ChevronLeft size={20} aria-hidden /></button>
                  <button type="button" onClick={() => step(1)} aria-label="Next photo"><ChevronRight size={20} aria-hidden /></button>
                </>
              )}
              <a href={photosHref()} className="btn-soft-outline inline-flex items-center gap-2 rounded-[var(--radius-lg)] px-4 py-2 text-sm">
                All photos <ArrowRight size={16} aria-hidden />
              </a>
            </div>
          </div>

          <div className="photo-stage__frame">
            <button
              key={photo.file}
              type="button"
              className="photo-stage__photo"
              onClick={() => setOpenPhoto(active)}
              aria-label={`Open photo: ${photo.alt}`}
            >
              <img src={photo.large} alt="" decoding="async" fetchPriority={active === 0 ? "high" : "auto"} />
            </button>
          </div>
        </div>
      )}

      <PhotoLightbox photos={photos} index={openPhoto} onIndexChange={setOpenPhoto} onClose={() => setOpenPhoto(null)} />
    </section>
  )
}
