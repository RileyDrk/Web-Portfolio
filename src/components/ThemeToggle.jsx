import { Moon, Sun } from "lucide-react"

/** The dark/light switch. State lives in useTheme(). */
export default function ThemeToggle({ darkMode, onToggle, compact }) {
  const knob = compact ? "size-[18px]" : "size-[19px]"
  const gutter = compact ? 3 : 4
  const darkInsetPx = compact ? 21 : 23
  const track =
    compact === true ? "h-[1.875rem] w-[3rem]" : "h-8 min-w-[3.625rem] w-[3.625rem]"
  const iconInset = compact ? "left-[6px] right-[6px]" : "left-[9px] right-[9px]"

  return (
    <button
      type="button"
      onClick={onToggle}
      className={`relative shrink-0 ${track} rounded-[var(--radius-lg)] border-2 border-theme bg-surface-muted shadow-[var(--retro-shadow-sm)] transition-[background-color,box-shadow] duration-[var(--duration-theme)]`}
      aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={darkMode}
    >
      <span
        className={`pointer-events-none absolute ${iconInset} top-1/2 z-[1] flex -translate-y-1/2 items-center justify-between`}
      >
        <Sun
          size={compact ? 12 : 13}
          strokeWidth={2}
          className="shrink-0 text-[var(--highlight)]"
          aria-hidden
        />
        <Moon
          size={compact ? 12 : 13}
          strokeWidth={2}
          className="shrink-0 text-[var(--accent)] opacity-95"
          aria-hidden
        />
      </span>

      <span
        className={`pointer-events-none absolute top-1/2 z-[2] ${knob} -translate-y-1/2 rounded-[var(--radius-sm)] border-2 border-theme bg-[var(--surface)] shadow-[var(--retro-shadow-sm)] transition-[left] duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-150 motion-reduce:transition-none`}
        style={{
          left: darkMode ? `calc(100% - ${darkInsetPx}px)` : `${gutter}px`,
        }}
      />
    </button>
  )
}
