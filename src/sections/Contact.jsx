import { useEffect, useRef, useState } from "react"
import { FileText, Github, Linkedin } from "lucide-react"
import Reveal from "../components/Reveal"
import { about } from "../data/about"
import { profile, sections } from "../data/site"
import { resumeHref, resumeLinkProps } from "../lib/resume"
import { CONTACT_COPY_LINE } from "../lib/urls"

const external = { target: "_blank", rel: "noopener noreferrer" }

/** The clickable icon row (emails are listed below it): anything without a URL is left out. */
function socialLinks() {
  const resumeLink = resumeHref()
  return [
    profile.github && { label: "GitHub", Icon: Github, props: { href: profile.github, ...external }, newTab: true },
    profile.linkedin && { label: "LinkedIn", Icon: Linkedin, props: { href: profile.linkedin, ...external }, newTab: true },
    resumeLink && about.resume?.label && { label: "Resume", Icon: FileText, props: resumeLinkProps(resumeLink) },
  ].filter(Boolean)
}

export default function Contact() {
  const links = socialLinks()

  const [copyState, setCopyState] = useState("idle")
  const copyTimerRef = useRef(null)

  useEffect(() => () => window.clearTimeout(copyTimerRef.current), [])

  async function handleCopyEmails() {
    const text = CONTACT_COPY_LINE
    try {
      await navigator.clipboard.writeText(text)
      setCopyState("copied")
      window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopyState("idle"), 2200)
    } catch {
      window.prompt("Copy these addresses:", text)
      setCopyState("idle")
    }
  }

  return (
    <section id="contact" className="px-6 py-16 md:py-24">
      <div className="max-w-6xl mx-auto">
        <Reveal>
          <div className="contact-panel contact-panel-surface relative rounded-[var(--radius-xl)] border-2 border-theme overflow-hidden p-8 md:p-12 text-center">
            <div className="relative max-w-xl mx-auto">
              {sections.contact.label && <p className="section-label mb-2">{sections.contact.label}</p>}
              <h2 className="type-section text-theme mb-4">
                {sections.contact.title}
              </h2>
              {sections.contact.intro && <p className="text-muted text-lg mb-8 leading-relaxed">{sections.contact.intro}</p>}

              <ul className="flex flex-wrap justify-center gap-4" aria-label="Social links">
                {links.map((link) => {
                  const { label, props, newTab } = link
                  const Icon = link.Icon
                  return (
                    <li key={label}>
                      <a {...props} className="social-link">
                        <Icon size={28} strokeWidth={1.7} aria-hidden />
                        <span className="social-link__label">{label}</span>
                        {newTab && <span className="sr-only"> (opens in a new tab)</span>}
                      </a>
                    </li>
                  )
                })}
              </ul>

              <div className="mt-8 flex flex-col items-center gap-2 text-[0.78rem] sm:text-[0.8125rem]">
                <ul className="px-2 flex flex-wrap justify-center gap-x-6 gap-y-2">
                  {profile.emails.map((address) => (
                    <li key={address}>
                      <a href={`mailto:${address}`} className="font-mono tracking-normal text-muted break-all hover:underline underline-offset-4">
                        {address}
                      </a>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  aria-live="polite"
                  onClick={() => void handleCopyEmails()}
                  className="text-sm font-semibold accent hover:underline underline-offset-4 py-1"
                >
                  {copyState === "copied" ? "Copied to clipboard!" : "Copy email addresses"}
                </button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
