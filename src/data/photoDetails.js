/**
 * Photos live in src/assets/photos/. Drop a .jpg, .png or .webp file there and it shows up
 * on the home page strip and the Photos page automatically, resized for the web on build.
 *
 * Add an entry here (keyed by file name) to give a photo its place name and a description
 * for screen readers. Photos listed here come first, in this order; any others follow by name.
 */
export const photoDetails = {
  "city.jpg": {
    place: "",
    alt: "Travel portrait overlooking city streets and a distant skyline",
  },
  "mirror.jpg": {
    place: "",
    alt: "A playful travel photo reflected in a distorted mirror",
  },
}

/** Empty slots are shown as placeholders until there are this many real photos. Set to 0 to hide them. */
export const photoSlots = 8
