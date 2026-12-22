import { profile } from "../data/site"

/** Base-relative path for Vite public/ assets (handles subdirectory hosting). */
export function publicAssetUrl(path) {
  const trimmed = String(path ?? "").replace(/^\//, "")
  const encoded = trimmed
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/")
  const base =
    typeof import.meta !== "undefined" && import.meta.env?.BASE_URL
      ? String(import.meta.env.BASE_URL).replace(/\/?$/, "/")
      : "/"
  return `${base}${encoded}`
}

/** All contact addresses, one per line, for the "copy" button. */
export const CONTACT_COPY_LINE = profile.emails.join("\n")
