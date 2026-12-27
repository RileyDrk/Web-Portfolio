import { useState } from "react"
import { Loader2, Play } from "lucide-react"
import { games } from "../games"

/** Phones and tablets with no mouse attached. */
const touchOnly = () => !window.matchMedia("(any-pointer: fine)").matches

/** Intro and Play button; the game's code is only downloaded once it is pressed. */
export default function PlayableGame({ game, title, intro, note, needsMouse = false }) {
  const [status, setStatus] = useState("idle")
  const [loaded, setLoaded] = useState(null)
  const [unavailable] = useState(() => needsMouse && touchOnly())

  async function load() {
    setStatus("loading")
    try {
      const { default: Component } = await games[game]()
      setLoaded({ Component })
    } catch (error) {
      console.error(error)
      setStatus("error")
    }
  }

  if (unavailable) {
    return (
      <p className="text-muted leading-relaxed">
        {title} runs in the browser, but it needs a keyboard and mouse. Open this page on a computer to play it.
      </p>
    )
  }

  return (
    <>
      <p className="text-muted leading-relaxed mb-4">{intro}</p>
      {note && (
        <p className="text-muted text-sm leading-relaxed mb-6">
          <strong className="text-theme">Note:</strong> {note}
        </p>
      )}
      {loaded ? (
        <loaded.Component />
      ) : (
        <button
          type="button"
          className="btn-primary-fill px-6 py-3 cursor-pointer"
          disabled={status === "loading"}
          onClick={load}
        >
          {status === "loading" ? (
            <Loader2 size={18} className="animate-spin" aria-hidden />
          ) : (
            <Play size={18} aria-hidden />
          )}
          {status === "loading" ? "Loading…" : `Play ${title}`}
        </button>
      )}
      {status === "error" && !loaded && (
        <p role="alert" className="text-muted text-sm mt-4">
          The game didn&apos;t load. Check your connection and try again, or refresh the page.
        </p>
      )}
    </>
  )
}
