import Reveal from "./Reveal"

/** A home-page section: full-width band with a centred content column. */
export function Section({ id, bordered = false, className = "", children }) {
  return (
    <section
      id={id}
      className={`px-6 py-24 md:py-28 ${bordered ? "border-t-2 border-[var(--border-section)]" : ""} ${className}`.trim()}
    >
      <div className="max-w-6xl mx-auto">{children}</div>
    </section>
  )
}

/** Section label, heading, and optional intro. Extra content (e.g. a tagline) goes in children. */
export function SectionHeading({ label, title, intro, className = "", children }) {
  return (
    <Reveal className={`max-w-2xl mb-12 md:mb-14 ${className}`.trim()}>
      <p className="section-label mb-3">{label}</p>
      <h2 className="text-3xl md:text-5xl font-bold text-theme mb-4 tracking-normal">{title}</h2>
      {intro && <p className="text-muted text-lg leading-relaxed">{intro}</p>}
      {children}
    </Reveal>
  )
}
