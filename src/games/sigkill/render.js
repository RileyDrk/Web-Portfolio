/** Draws a world from engine.js onto a 1280 by 768 canvas. */
import sheet from "./assets/sprites.json"
import { TILE, VIEW, cellCenter, downhill } from "./engine"

const MINIMAP = { width: 256, height: 154, scale: 1 / 7.5 }
const PARALLAX = 0.3
const BACKDROP = { width: 3072, height: 1920 }
const POWERUP_COLOURS = [["speed", "0, 204, 255"], ["rage", "255, 26, 26"], ["ammo", "255, 191, 0"]]
const SPLAT_SIZE = 260
const SPLAT_SETTLED = 60

export function createRenderer(canvas, art, level) {
  const ctx = canvas.getContext("2d")
  const scratch = document.createElement("canvas")
  scratch.width = 64
  scratch.height = 64
  const scratchCtx = scratch.getContext("2d")
  const settledSplats = new WeakMap()
  let slowTint = 0

  /** `frames` is how far into the animation it is, in 60 Hz frames. */
  function frameOf(name, frames, loop = true) {
    const [x, y, width, height, count, speed, perRow] = sheet[name]
    const step = speed > 0 ? Math.floor(frames / speed) : 0
    const index = loop ? step % count : Math.min(step, count - 1)
    return [x + (index % perRow) * width, y + Math.floor(index / perRow) * height, width, height]
  }

  function sprite(name, x, y, { angle = 0, frames = 0, loop = true, alpha = 1, tint = null } = {}) {
    const [sx, sy, width, height] = frameOf(name, frames, loop)
    let source = art.sprites
    let left = sx
    let top = sy
    if (tint) {
      scratchCtx.globalCompositeOperation = "source-over"
      scratchCtx.clearRect(0, 0, 64, 64)
      scratchCtx.drawImage(art.sprites, sx, sy, width, height, 0, 0, width, height)
      scratchCtx.globalCompositeOperation = "source-atop"
      scratchCtx.fillStyle = tint
      scratchCtx.fillRect(0, 0, width, height)
      source = scratch
      left = 0
      top = 0
    }
    ctx.globalAlpha = alpha
    if (angle === 0) {
      ctx.drawImage(source, left, top, width, height, Math.round(x - width / 2), Math.round(y - height / 2), width, height)
    } else {
      ctx.save()
      ctx.translate(Math.round(x), Math.round(y))
      ctx.rotate(angle)
      ctx.drawImage(source, left, top, width, height, -width / 2, -height / 2, width, height)
      ctx.restore()
    }
    ctx.globalAlpha = 1
  }

  const inView = (view, x, y, margin = 64) =>
    x > view.left - margin && x < view.right + margin && y > view.top - margin && y < view.bottom + margin

  // Particles slow down by `friction` each frame, so their position is a geometric series of their age.
  function particles(target, { x, y, age, particles: list }, friction, size, colour, lifetime) {
    const travelled = (1 - (1 - friction) ** age) * ((1 - friction) / friction)
    for (const particle of list) {
      if (lifetime && age > lifetime * particle.life) continue
      target.fillStyle = colour(particle.shade)
      target.fillRect(x + particle.vx * travelled - size / 2, y + particle.vy * travelled - size / 2, size, size)
    }
  }
  const debris = (shade) => `rgb(${45 + shade * 45}, ${25 + shade * 60}, ${35 + shade * 53})`
  const fire = (shade) => `rgb(255, ${Math.round(70 + shade * 150)}, ${Math.round(shade * 40)})`

  /** Debris stays for good, so once it stops moving it is kept as a small picture. */
  function drawSplat(splat) {
    if (splat.age < SPLAT_SETTLED) {
      particles(ctx, splat, 0.12, 4, debris)
      return
    }
    let picture = settledSplats.get(splat)
    if (!picture) {
      picture = document.createElement("canvas")
      picture.width = SPLAT_SIZE
      picture.height = SPLAT_SIZE
      particles(picture.getContext("2d"), { ...splat, x: SPLAT_SIZE / 2, y: SPLAT_SIZE / 2 }, 0.12, 4, debris)
      settledSplats.set(splat, picture)
    }
    ctx.drawImage(picture, Math.round(splat.x - SPLAT_SIZE / 2), Math.round(splat.y - SPLAT_SIZE / 2))
  }

  function drawPlayer(world) {
    const { player, frame } = world
    const action = player.vx || player.vy ? "Run" : "Stand"
    const name = action + (player.weapon?.name ?? "")
    const active = POWERUP_COLOURS.find(([item]) => player.active[item] > 0)
    const options = { angle: player.angle, frames: frame }
    if (player.dashLeft > 0) {
      const speed = Math.hypot(player.vx, player.vy)
      for (const [behind, alpha] of [[32, 0.25], [16, 0.5]]) {
        sprite(name, player.x - (player.vx / speed) * behind, player.y - (player.vy / speed) * behind, { ...options, alpha })
      }
    }
    sprite(name, player.x, player.y, {
      ...options,
      alpha: player.invincible > 0 ? 0.5 : 1,
      tint: active && `rgba(${active[1]}, ${0.35 + 0.2 * Math.sin(frame / 10)})`,
    })
    if (player.active.shield > 0) {
      sprite("ShieldArc", player.x + Math.cos(player.angle) * 20, player.y + Math.sin(player.angle) * 20, options)
    }
  }

  function healthBar({ x, y, health, maxHealth }) {
    const left = Math.round(x - 24)
    const top = Math.round(y - 40)
    ctx.fillStyle = "#14161f"
    ctx.fillRect(left - 2, top - 2, 52, 8)
    ctx.fillStyle = "#d7263d"
    ctx.fillRect(left, top, 48 * Math.max(0, health / maxHealth), 4)
    ctx.fillStyle = "#14161f"
    for (let i = 1; i < maxHealth; i += 1) ctx.fillRect(left + (48 * i) / maxHealth - 1, top, 2, 4)
  }

  /** The debug view: each tile points at the next one toward the player, and chasing enemies show their waypoint. */
  function drawFlowField(world, view) {
    const { grid, distances } = world
    ctx.lineWidth = 2
    ctx.font = "12px monospace"
    ctx.textAlign = "center"
    for (let row = Math.floor(view.top / TILE); row <= view.bottom / TILE; row += 1) {
      for (let column = Math.floor(view.left / TILE); column <= view.right / TILE; column += 1) {
        const gx = column - grid.x
        const gy = row - grid.y
        if (gx < 0 || gx >= grid.width || gy < 0 || gy >= grid.height) continue
        const cell = gy * grid.width + gx
        const steps = distances[cell]
        const next = downhill(world, cell)
        if (next === -1) continue
        const { x, y } = cellCenter(world, cell)
        const to = cellCenter(world, next)
        const hue = Math.min(280, 150 + steps * 4)
        ctx.fillStyle = `hsla(${hue}, 80%, 55%, 0.16)`
        ctx.fillRect(x - TILE / 2 + 1, y - TILE / 2 + 1, TILE - 2, TILE - 2)
        ctx.strokeStyle = `hsl(${hue}, 85%, 70%)`
        ctx.save()
        ctx.translate(x, y - 6)
        ctx.rotate(Math.atan2(to.y - y, to.x - x))
        ctx.beginPath()
        ctx.moveTo(-10, 0)
        ctx.lineTo(10, 0)
        ctx.moveTo(4, -6)
        ctx.lineTo(10, 0)
        ctx.lineTo(4, 6)
        ctx.stroke()
        ctx.restore()
        ctx.fillStyle = "rgba(255, 255, 255, 0.75)"
        ctx.fillText(steps, x, y + 24)
      }
    }
    for (const npc of world.npcs) {
      if (npc.mode !== "follow" || !npc.hasSeenPlayer) continue
      const target = npc.waypoint ?? world.player
      ctx.strokeStyle = npc.waypoint ? "#4dff88" : "#ff5c5c"
      ctx.beginPath()
      ctx.moveTo(npc.x, npc.y)
      ctx.lineTo(target.x, target.y)
      ctx.stroke()
    }
  }

  function drawMinimap(world) {
    const { player } = world
    const left = VIEW.width - MINIMAP.width - 12
    const top = 12
    ctx.save()
    ctx.beginPath()
    ctx.rect(left, top, MINIMAP.width, MINIMAP.height)
    ctx.clip()
    ctx.fillStyle = "rgba(12, 13, 20, 0.88)"
    ctx.fillRect(left, top, MINIMAP.width, MINIMAP.height)
    ctx.translate(left + MINIMAP.width / 2, top + MINIMAP.height / 2)
    ctx.scale(MINIMAP.scale, MINIMAP.scale)
    ctx.translate(-player.x, -player.y)

    ctx.fillStyle = "#646a94"
    for (const [, x, y, , blocks] of level.tiles) {
      if (blocks) ctx.fillRect(x - TILE / 2 - 2, y - TILE / 2 - 2, TILE + 4, TILE + 4)
    }
    const dot = (x, y, radius, colour) => {
      ctx.fillStyle = colour
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.fill()
    }
    for (const door of world.doors) {
      if (door.open && door.keyId !== -1) continue
      ctx.fillStyle = door.keyId === -1 ? "#5fe0c0" : door.keyId === 1 ? "#f0bc71" : "#bf9de9"
      ctx.fillRect(door.x - TILE / 2, door.y - TILE / 2, TILE, TILE)
    }
    for (const key of world.keys) dot(key.x, key.y, 34, key.id === 1 ? "#f0bc71" : "#bf9de9")
    for (const npc of world.npcs) dot(npc.x, npc.y, 24, "#ff5c5c")
    dot(player.x, player.y, 32, "#ffffff")
    ctx.restore()
    ctx.strokeStyle = "#646a94"
    ctx.lineWidth = 2
    ctx.strokeRect(left, top, MINIMAP.width, MINIMAP.height)
  }

  return function draw(world, { showField = false } = {}) {
    const { camera, frame } = world
    const cameraX = Math.round(camera.x)
    const cameraY = Math.round(camera.y)
    const view = {
      left: cameraX - VIEW.width / 2, right: cameraX + VIEW.width / 2,
      top: cameraY - VIEW.height / 2, bottom: cameraY + VIEW.height / 2,
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = "#14151d"
    ctx.fillRect(0, 0, VIEW.width, VIEW.height)
    ctx.translate(-view.left, -view.top)

    // The yard outside sits further away, so it moves less than the floor.
    const middleX = (world.grid.x + world.grid.width / 2) * TILE
    const middleY = (world.grid.y + world.grid.height / 2) * TILE
    for (const [x, y] of level.backdrops) {
      ctx.drawImage(art.backdrop,
        Math.round(x + (cameraX - middleX) * PARALLAX - BACKDROP.width / 2),
        Math.round(y + (cameraY - middleY) * PARALLAX - BACKDROP.height / 2), BACKDROP.width, BACKDROP.height)
    }
    for (const [name, x, y, angle] of level.tiles) {
      if (inView(view, x, y, 170)) sprite(name, x, y, { angle: (angle * Math.PI) / 180, frames: frame })
    }
    for (const door of world.doors) {
      if (inView(view, door.x, door.y)) {
        sprite(door.name, door.x, door.y, { frames: frame, alpha: door.open && door.keyId !== -1 ? 0.27 : 1 })
      }
    }
    for (const splat of world.splats) if (inView(view, splat.x, splat.y, 130)) drawSplat(splat)
    for (const corpse of world.corpses) {
      if (!inView(view, corpse.x, corpse.y)) continue
      const [, , , , count, speed] = sheet[`${corpse.name}Death`]
      const dying = corpse.age < count * speed
      sprite(corpse.name + (dying ? "Death" : "Dead"), corpse.x, corpse.y, { angle: corpse.angle, frames: corpse.age })
    }
    if (showField) drawFlowField(world, view)

    for (const pickup of [...world.pickups, ...world.keys]) {
      if (inView(view, pickup.x, pickup.y)) sprite(pickup.name, pickup.x, pickup.y, { frames: frame })
    }
    for (const weapon of world.weapons) {
      if (!inView(view, weapon.x, weapon.y)) continue
      const near = weapon === world.nearbyWeapon
      sprite(weapon.name, weapon.x, weapon.y, near ? { tint: `rgba(51, 255, 191, ${0.5 + 0.1 * Math.sin(frame / 12)})` } : {})
      if (near) {
        ctx.font = "600 15px monospace"
        ctx.textAlign = "center"
        ctx.lineWidth = 4
        ctx.strokeStyle = "#14161f"
        ctx.strokeText("E", weapon.x, weapon.y - 20)
        ctx.fillStyle = "#33ffbf"
        ctx.fillText("E", weapon.x, weapon.y - 20)
      }
    }
    for (const npc of world.npcs) {
      if (inView(view, npc.x, npc.y)) {
        sprite(npc.name, npc.x, npc.y, { angle: npc.angle, frames: frame, alpha: npc.invincible > 0 ? 0.5 : 1 })
      }
    }
    if (world.status !== "dead") drawPlayer(world)
    for (const bullet of world.bullets) sprite(bullet.sprite, bullet.x, bullet.y, { angle: bullet.angle })
    for (const flash of world.flashes) {
      sprite("MuzzleFlash", flash.x, flash.y, { angle: flash.angle, frames: flash.age, loop: false })
    }
    for (const explosion of world.explosions) particles(ctx, explosion, 0.04, 6, fire, 40)
    for (const npc of world.npcs) if (inView(view, npc.x, npc.y)) healthBar(npc)
    healthBar(world.player)

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    slowTint += ((world.timeScale === 1 ? 0 : 1) - slowTint) * 0.15
    if (slowTint > 0.01) {
      const shade = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 200, VIEW.width / 2, VIEW.height / 2, 780)
      shade.addColorStop(0, "rgba(90, 120, 255, 0.05)")
      shade.addColorStop(1, "rgba(60, 50, 190, 0.55)")
      ctx.globalAlpha = slowTint
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, VIEW.width, VIEW.height)
      ctx.globalAlpha = 1
    }
    drawMinimap(world)
  }
}

