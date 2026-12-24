/** A project's tech list as tags. `interactive` adds the card hover tint. */
export default function TechTags({ tech = [], interactive = false, className = "" }) {
  const hover = interactive
    ? "transition-[background-color,border-color] duration-200 group-hover:bg-[var(--accent-soft)] group-hover:border-[color-mix(in_oklch,var(--accent)_45%,var(--border))]"
    : ""

  return (
    <ul className={`flex flex-wrap gap-2 ${className}`.trim()} aria-label="Technologies">
      {tech.map((item) => (
        <li
          key={item}
          className={`mono px-3 py-1 text-xs font-semibold rounded-[var(--radius-sm)] border-2 border-theme bg-surface-muted text-theme ${hover}`.trim()}
        >
          {item}
        </li>
      ))}
    </ul>
  )
}
