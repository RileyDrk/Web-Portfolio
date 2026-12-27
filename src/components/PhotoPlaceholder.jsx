import { Camera } from "lucide-react"

/** An empty photo slot, shown until a real photo is added to src/assets/photos/. */
export default function PhotoPlaceholder({ aspect, className = "" }) {
  return (
    <div className={`photo-placeholder ${className}`.trim()} style={{ aspectRatio: aspect }} aria-hidden="true">
      <Camera size={26} strokeWidth={1.6} />
      <span className="mono">coming-soon.jpg</span>
    </div>
  )
}
