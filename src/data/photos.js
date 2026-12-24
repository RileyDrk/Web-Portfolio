import { photoDetails, photoSlots } from "./photoDetails"

/** Web-sized copies made at build time by vite-imagetools: thumbnails for the strip and grid, large for the viewer. */
const thumbs = import.meta.glob("../assets/photos/*.{jpg,jpeg,png,webp}", {
  eager: true,
  import: "default",
  query: { w: "900", format: "webp", quality: "80" },
})
const larges = import.meta.glob("../assets/photos/*.{jpg,jpeg,png,webp}", {
  eager: true,
  import: "default",
  query: { w: "2000", format: "webp", quality: "85" },
})

const fileName = (path) => path.split("/").pop()
const order = Object.keys(photoDetails)
const rank = (file) => (order.includes(file) ? order.indexOf(file) : order.length)

export const photos = Object.keys(thumbs)
  .map((path) => {
    const file = fileName(path)
    const { place = "", alt } = photoDetails[file] ?? {}
    return {
      file,
      place,
      src: thumbs[path],
      large: larges[path] ?? thumbs[path],
      alt: alt || (place ? `Photo from ${place}` : "Travel photo"),
    }
  })
  .sort((a, b) => rank(a.file) - rank(b.file) || a.file.localeCompare(b.file))

/** Placeholder tiles that fill empty slots; alternating shapes keep the layout looking realistic. */
export const photoPlaceholders = Array.from({ length: Math.max(0, photoSlots - photos.length) }, (_, index) => ({
  id: `placeholder-${index}`,
  aspect: index % 2 === 0 ? "4 / 3" : "3 / 4",
}))

