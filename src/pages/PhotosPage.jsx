import { useState } from "react"
import { ArrowLeft } from "lucide-react"
import PhotoLightbox from "../components/PhotoLightbox"
import PhotoPlaceholder from "../components/PhotoPlaceholder"
import Reveal from "../components/Reveal"
import { photoPlaceholders, photos } from "../data/photos"
import { photosPage } from "../data/site"
import { goHome } from "../router/useRoute"

export default function PhotosPage() {
  const [openPhoto, setOpenPhoto] = useState(null)

  return (
    <article className="px-6 py-16 md:py-24">
      <div className="max-w-6xl mx-auto">
        <Reveal className="max-w-3xl mb-12">
          <button type="button" onClick={goHome} className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-[var(--accent)] transition-colors mb-12 cursor-pointer">
            <ArrowLeft size={18} strokeWidth={1.85} aria-hidden /> Back to home
          </button>
          <p className="section-label mb-2">{photosPage.label}</p>
          <h1 className="type-page text-theme mb-4">{photosPage.title}</h1>
          {photosPage.intro && <p className="text-muted text-lg leading-relaxed">{photosPage.intro}</p>}
        </Reveal>

        <ul className="columns-1 sm:columns-2 lg:columns-3 gap-6 lg:gap-8">
          {photos.map((photo, index) => (
            <li key={photo.file} className="break-inside-avoid mb-6 lg:mb-8">
              <figure>
                <button type="button" className="photo-grid__photo" onClick={() => setOpenPhoto(index)} aria-label={`Open photo: ${photo.alt}`}>
                  <img src={photo.src} alt="" loading="lazy" decoding="async" />
                </button>
                <figcaption className="mono text-sm text-muted mt-2">
                  {photo.file}{photo.place && <> · {photo.place}</>}
                </figcaption>
              </figure>
            </li>
          ))}
          {photoPlaceholders.map(({ id, aspect }) => (
            <li key={id} className="break-inside-avoid mb-6 lg:mb-8" aria-hidden="true">
              <PhotoPlaceholder aspect={aspect} />
            </li>
          ))}
        </ul>
      </div>

      <PhotoLightbox photos={photos} index={openPhoto} onIndexChange={setOpenPhoto} onClose={() => setOpenPhoto(null)} />
    </article>
  )
}
