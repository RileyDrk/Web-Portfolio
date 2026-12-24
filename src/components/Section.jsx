import Reveal from "./Reveal"

/** A home-page section: full-width band with a centred content column. */
export function Section({ id, bordered = false, className = "", children }) {
  return (
    <section
      id={id}
      className={`px-6 py-16 md:py-24 ${bordered ? "border-t-2 border-[var(--border-section)]" : ""} ${className}`.trim()}
    >
      <div className="max-w-6xl mx-auto">{children}</div>
    </section>
  )
}

/** Section label, heading, and optional intro. Extra content (e.g. a tagline) goes in children. */
export function SectionHeading({ label, title, intro, className = "", children }) {
  return (
    <Reveal className={`max-w-2xl mb-12 ${className}`.trim()}>
      <p className="section-label mb-2">{label}</p>
      <h2 className="type-section text-theme mb-4">{title}</h2>
      {intro && <p className="text-muted text-lg leading-relaxed max-w-[65ch]">{intro}</p>}
      {children}
    </Reveal>
  )
}
