import { useEffect, useRef } from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"

/** Full-screen photo viewer. Arrow keys move between photos; Esc or the close button exits. */
export default function PhotoLightbox({ photos, index, onIndexChange, onClose }) {
  const dialogRef = useRef(null)
  const open = index !== null && photos[index]
  const photo = open ? photos[index] : null

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  function step(direction) {
    onIndexChange((index + direction + photos.length) % photos.length)
  }

  function handleKeyDown(event) {
    if (photos.length < 2) return
    if (event.key === "ArrowLeft") step(-1)
    if (event.key === "ArrowRight") step(1)
  }

  return (
    <dialog
      ref={dialogRef}
      className="photo-lightbox"
      aria-label="Photo viewer"
      onClose={onClose}
      onKeyDown={handleKeyDown}
      onClick={(event) => {
        if (event.target === dialogRef.current) dialogRef.current.close()
      }}
    >
      {photo && (
        <figure className="photo-lightbox__figure">
          <img src={photo.large} alt={photo.alt} className="photo-lightbox__image" />
          <figcaption className="photo-lightbox__bar">
            <span className="mono">
              {photo.file}
              {photo.place && <span className="text-muted"> · {photo.place}</span>}
            </span>
            <span className="photo-lightbox__controls">
              {photos.length > 1 && (
                <>
                  <button type="button" onClick={() => step(-1)} aria-label="Previous photo"><ChevronLeft size={20} aria-hidden /></button>
                  <span className="mono text-muted" aria-live="polite">{index + 1} / {photos.length}</span>
                  <button type="button" onClick={() => step(1)} aria-label="Next photo"><ChevronRight size={20} aria-hidden /></button>
                </>
              )}
              <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Close photo viewer"><X size={20} aria-hidden /></button>
            </span>
          </figcaption>
        </figure>
      )}
    </dialog>
  )
}
