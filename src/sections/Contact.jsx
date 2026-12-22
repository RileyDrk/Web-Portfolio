import { useEffect, useRef, useState } from "react"
import { Download } from "lucide-react"
import Reveal from "../components/Reveal"
import { about } from "../data/about"
import { profile, sections } from "../data/site"
import { resumeHref, resumeLinkProps } from "../lib/resume"
import { CONTACT_COPY_LINE } from "../lib/urls"

export default function Contact() {
  const resumeLink = resumeHref()
  const showResume = Boolean(resumeLink && about.resume?.label)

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
    <section id="contact" className="px-6 pt-24 pb-20 md:pt-32 md:pb-24">
      <div className="max-w-6xl mx-auto">
        <Reveal delayMs={40}>
          <div className="contact-panel contact-panel-surface relative rounded-[var(--radius-xl)] border-2 border-theme overflow-hidden p-6 sm:p-10 md:p-16 text-center">
            <div
              className="contact-panel-deco absolute -top-24 left-1/2 -translate-x-1/2 w-[min(92vw,26rem)] h-40 pointer-events-none"
              aria-hidden
            />

            <div className="relative max-w-xl mx-auto">
              <p className="section-label mb-4">{sections.contact.label}</p>
              <h2 className="text-[clamp(1.5rem,6vw,3rem)] font-bold text-theme mb-5 tracking-normal text-balance">
                {sections.contact.title}
              </h2>
              <p className="text-muted text-lg mb-8 leading-relaxed">{sections.contact.intro}</p>

              <div className="flex flex-col items-stretch gap-4 max-w-sm mx-auto w-full">
                {showResume && (
                  <a
                    {...resumeLinkProps(resumeLink)}
                    className="btn-primary-fill inline-flex justify-center items-center gap-2 rounded-[var(--radius-xl)] px-10 py-[1rem] text-[1.025rem]"
                  >
                    <Download size={18} strokeWidth={1.85} aria-hidden />
                    Resume
                  </a>
                )}
                <button
                  type="button"
                  aria-live="polite"
                  onClick={() => void handleCopyEmails()}
                  className="text-sm font-semibold accent hover:underline underline-offset-4 py-1"
                >
                  {copyState === "copied" ? "Copied to clipboard!" : "Copy email addresses"}
                </button>
              </div>

              <ul className="mt-10 px-2 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[0.78rem] sm:text-[0.8125rem]">
                {profile.emails.map((address) => (
                  <li key={address}>
                    <a href={`mailto:${address}`} className="font-mono tracking-normal text-muted break-all hover:underline underline-offset-4">
                      {address}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="sr-only">Email contact addresses and resume download.</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
