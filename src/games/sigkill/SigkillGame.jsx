import { useEffect, useRef, useState } from "react"
import { Maximize, Route, RotateCcw, Volume2, VolumeX } from "lucide-react"
import level from "./assets/level.json"
import { createAudio, loadArt } from "./assets"
import { ITEMS, VIEW, WEAPONS, createWorld, emptyInput, objective, step, timeSlowRatio } from "./engine"
import { createRenderer } from "./render"
import "./sigkill.css"

const FRAME = 1000 / 60
/** After a hitch, skip ahead instead of racing to catch up. */
const MAX_STEPS = 5

const HELD_KEYS = {
  KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down",
  KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
}
const PRESSED_KEYS = { ShiftLeft: "dash", ShiftRight: "dash", Space: "timeSlow", KeyE: "interact" }
const ITEM_KEYS = { Digit1: "speed", Digit2: "shield", Digit3: "rage", Digit4: "ammo" }
const ITEM_LABELS = { speed: "Speed", shield: "Shield", rage: "Rage", ammo: "Ammo" }
const DIFFICULTIES = { easy: "Easy", normal: "Normal", hard: "Hard" }
const CONTROLS = [
  ["WASD", "move"], ["Mouse", "aim, click to shoot"], ["E", "pick up a weapon"], ["Space", "slow time"],
  ["Shift", "dash (or right-click)"], ["1-4", "use a power-up"], ["F", "show the flow field"], ["P", "pause"],
]

/** The parts of the world shown outside the canvas. Compared as text, so React only updates on a change. */
function readHud(world) {
  const { player } = world
  return {
    status: world.status,
    health: player.health,
    maxHealth: player.maxHealth,
    weapon: player.weapon?.name.replace("GrenadeLauncher", "Grenade launcher") ?? null,
    ammo: player.active.ammo > 0 ? "∞" : player.weapon?.ammo ?? 0,
    mag: player.weapon ? WEAPONS[player.weapon.name].mag : 0,
    items: ITEMS.map((item) => ({ item, count: player.items[item], active: player.active[item] > 0 })),
    timeSlow: Math.round(timeSlowRatio(world) * 50) / 50,
    slowed: world.timeScale !== 1,
    enemies: world.npcs.length,
    objective: objective(world),
    seconds: Math.floor(world.frame / 60),
  }
}

const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`

export default function SigkillGame() {
  const [phase, setPhase] = useState("loading") // loading | error | ready | playing | paused | dead | won
  const [difficulty, setDifficulty] = useState("normal")
  const [muted, setMuted] = useState(false)
  const [showField, setShowField] = useState(false)
  const [hud, setHud] = useState(() => readHud(createWorld(level)))
  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const gameRef = useRef(null) // { world, draw, audio, input }
  const optionsRef = useRef({ showField: false })

  useEffect(() => {
    let cancelled = false
    const audio = createAudio()
    loadArt().then((art) => {
      if (cancelled) return
      const world = createWorld(level)
      const draw = createRenderer(canvasRef.current, art, level)
      gameRef.current = { world, draw, audio, input: emptyInput() }
      draw(world)
      setPhase("ready")
    }).catch((error) => {
      console.error(error)
      if (!cancelled) setPhase("error")
    })
    return () => {
      cancelled = true
      audio.stop()
    }
  }, [])

  // The game loop: fixed 60 Hz steps however fast the screen refreshes.
  useEffect(() => {
    if (phase !== "playing") return undefined
    const game = gameRef.current
    let request = 0
    let last = performance.now()
    let owed = 0
    let shownHud = ""

    function tick(now) {
      owed = Math.min(owed + now - last, FRAME * MAX_STEPS)
      last = now
      // The small allowance keeps a 60 Hz screen at one step per refresh despite timer jitter.
      while (owed >= FRAME - 1) {
        step(game.world, game.input)
        Object.assign(game.input, { dash: false, interact: false, timeSlow: false, item: null })
        owed = Math.max(0, owed - FRAME)
      }
      game.audio.play(game.world.sounds)
      game.world.sounds.length = 0
      game.draw(game.world, optionsRef.current)

      const next = readHud(game.world)
      const text = JSON.stringify(next)
      if (text !== shownHud) {
        shownHud = text
        setHud(next)
      }
      if (game.world.status === "playing") request = requestAnimationFrame(tick)
      else setPhase(game.world.status)
    }
    request = requestAnimationFrame(tick)

    const pause = () => setPhase("paused")
    const pauseIfHidden = () => { if (document.hidden) pause() }
    window.addEventListener("blur", pause)
    document.addEventListener("visibilitychange", pauseIfHidden)
    return () => {
      cancelAnimationFrame(request)
      window.removeEventListener("blur", pause)
      document.removeEventListener("visibilitychange", pauseIfHidden)
      const { aimX, aimY } = game.input
      game.input = { ...emptyInput(), aimX, aimY }
    }
  }, [phase])

  function resume() {
    gameRef.current.audio.start()
    canvasRef.current.focus({ preventScroll: true })
    setPhase("playing")
  }

  function start() {
    const game = gameRef.current
    game.world = createWorld(level, difficulty)
    game.input = emptyInput()
    setHud(readHud(game.world))
    resume()
  }

  function toggleField() {
    const next = !showField
    setShowField(next)
    optionsRef.current = { showField: next }
    if (phase !== "playing") gameRef.current?.draw(gameRef.current.world, optionsRef.current)
  }

  function toggleMuted() {
    setMuted(!muted)
    gameRef.current?.audio.setMuted(!muted)
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen()
    else rootRef.current.requestFullscreen?.().catch(() => {})
  }

  function handleKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const { code, repeat } = event
    if (phase !== "playing") {
      if (code === "KeyP" && phase === "paused") resume()
      return
    }
    const { input } = gameRef.current
    if (HELD_KEYS[code]) input[HELD_KEYS[code]] = true
    else if (PRESSED_KEYS[code]) input[PRESSED_KEYS[code]] ||= !repeat
    else if (ITEM_KEYS[code]) input.item = repeat ? null : ITEM_KEYS[code]
    else if (code === "KeyF" && !repeat) toggleField()
    else if ((code === "KeyP" || code === "Escape") && !repeat) setPhase("paused")
    else return
    event.preventDefault()
  }

  function handleKeyUp({ code }) {
    if (gameRef.current && HELD_KEYS[code]) gameRef.current.input[HELD_KEYS[code]] = false
  }

  function aimAt(event) {
    // In fullscreen the canvas is letterboxed inside its box.
    const box = canvasRef.current.getBoundingClientRect()
    const scale = Math.min(box.width / VIEW.width, box.height / VIEW.height)
    gameRef.current.input.aimX = (event.clientX - box.left - box.width / 2) / scale
    gameRef.current.input.aimY = (event.clientY - box.top - box.height / 2) / scale
  }

  function handlePointerDown(event) {
    if (phase !== "playing") return
    aimAt(event)
    if (event.button === 0) {
      event.currentTarget.setPointerCapture(event.pointerId)
      gameRef.current.input.shoot = true
    } else if (event.button === 2) {
      gameRef.current.input.dash = true
    }
  }

  const canStart = phase === "ready" || phase === "dead" || phase === "won"

  return (
    <div className="sigkill" ref={rootRef}>
      <div className="sigkill-hud">
        <div className="sigkill-stat">
          <span className="sigkill-label">Health</span>
          <span className="sigkill-pips" role="img" aria-label={`${hud.health} of ${hud.maxHealth}`}>
            {Array.from({ length: hud.maxHealth }, (_, i) => <i key={i} data-full={i < hud.health ? "" : undefined} />)}
          </span>
        </div>
        <div className="sigkill-stat">
          <span className="sigkill-label">Time slow</span>
          <span className="sigkill-meter" data-active={hud.slowed ? "" : undefined}>
            <i style={{ transform: `scaleX(${hud.timeSlow})` }} />
          </span>
        </div>
        <div className="sigkill-stat sigkill-stat--weapon">
          <span className="sigkill-label">{hud.weapon ?? "Unarmed"}</span>
          <span className="sigkill-value">{hud.weapon ? `${hud.ammo} / ${hud.mag}` : "Find a weapon"}</span>
        </div>
        <ul className="sigkill-items" aria-label="Power-ups">
          {hud.items.map(({ item, count, active }, i) => (
            <li key={item} data-active={active ? "" : undefined} data-empty={count === 0 && !active ? "" : undefined}>
              <kbd>{i + 1}</kbd> {ITEM_LABELS[item]} <b>{count}</b>
            </li>
          ))}
        </ul>
      </div>

      <div className="sigkill-frame">
        <canvas
          ref={canvasRef}
          width={VIEW.width}
          height={VIEW.height}
          tabIndex={0}
          role="application"
          aria-label="SIGKILL. Needs a keyboard and mouse; the controls are listed below."
          data-playing={phase === "playing" ? "" : undefined}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onBlur={() => { if (phase === "playing") setPhase("paused") }}
          onPointerDown={handlePointerDown}
          onPointerMove={(event) => { if (phase === "playing") aimAt(event) }}
          onPointerUp={(event) => { if (event.button === 0 && gameRef.current) gameRef.current.input.shoot = false }}
          onPointerCancel={() => { if (gameRef.current) gameRef.current.input.shoot = false }}
          onContextMenu={(event) => { if (phase === "playing") event.preventDefault() }}
        />
        {phase !== "playing" && (
          <div className="sigkill-overlay">
            {phase === "loading" && <p>Loading the level…</p>}
            {phase === "error" && <p role="alert">The game&apos;s art didn&apos;t load. Refresh the page to try again.</p>}
            {phase === "ready" && <p className="sigkill-title">Loading Dock</p>}
            {phase === "paused" && <p className="sigkill-title">Paused</p>}
            {phase === "dead" && (
              <>
                <p className="sigkill-title">You died</p>
                <p>{hud.enemies} of {level.npcs.length} robots left. {hud.objective}.</p>
              </>
            )}
            {phase === "won" && (
              <>
                <p className="sigkill-title">Level clear</p>
                <p>{formatTime(hud.seconds)}, {level.npcs.length - hud.enemies} of {level.npcs.length} robots destroyed.</p>
              </>
            )}
            {canStart && (
              <div className="sigkill-choice" role="group" aria-label="Difficulty">
                {Object.entries(DIFFICULTIES).map(([key, label]) => (
                  <button key={key} type="button" aria-pressed={difficulty === key} onClick={() => setDifficulty(key)}>
                    {label}
                  </button>
                ))}
              </div>
            )}
            {canStart && (
              <button type="button" className="btn-primary-fill sigkill-go" onClick={start}>
                {phase === "ready" ? "Start" : "Play again"}
              </button>
            )}
            {phase === "paused" && (
              <button type="button" className="btn-primary-fill sigkill-go" onClick={resume}>Resume</button>
            )}
          </div>
        )}
      </div>

      <div className="sigkill-bar">
        <p className="sigkill-objective">{hud.objective}. {hud.enemies} robots left.</p>
        {/* Without this, clicking a button would take focus from the canvas and pause the game. */}
        <div className="sigkill-buttons" onMouseDown={(event) => event.preventDefault()}>
          <button type="button" aria-pressed={showField} onClick={toggleField}>
            <Route size={16} aria-hidden /> Flow field
          </button>
          <button type="button" aria-label={muted ? "Turn sound on" : "Turn sound off"} onClick={toggleMuted}>
            {muted ? <VolumeX size={16} aria-hidden /> : <Volume2 size={16} aria-hidden />}
          </button>
          <button type="button" aria-label="Fullscreen" onClick={toggleFullscreen}>
            <Maximize size={16} aria-hidden />
          </button>
          <button type="button" disabled={phase !== "paused"} onClick={start}>
            <RotateCcw size={16} aria-hidden /> Restart
          </button>
        </div>
      </div>

      <dl className="sigkill-controls">
        {CONTROLS.map(([key, action]) => (
          <div key={key}><dt><kbd>{key}</kbd></dt><dd>{action}</dd></div>
        ))}
      </dl>
    </div>
  )
}
