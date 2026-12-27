import { Github, Mail } from "lucide-react"
import { profile } from "../data/site"

export default function Footer() {
  return (
    <footer className="relative z-10 px-6 pb-12">
      <div className="max-w-6xl mx-auto border-t-2 border-[var(--border-section)] pt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 text-sm text-muted">
        <p>© {new Date().getFullYear()} {profile.name}</p>
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-4 font-semibold">
          <li>
            <a href={profile.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[var(--accent)]">
              <Github size={16} aria-hidden /> GitHub<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
          <li>
            <a href={`mailto:${profile.emails[0]}`} className="inline-flex items-center gap-2 hover:text-[var(--accent)]">
              <Mail size={16} aria-hidden /> Email
            </a>
          </li>
          <li>
            <a href="#hero" className="hover:text-[var(--accent)]">Back to top</a>
          </li>
        </ul>
      </div>
    </footer>
  )
}
