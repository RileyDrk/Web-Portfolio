/**
 * SIGKILL's gameplay, ported from Scene_Play.cpp. No DOM in here, so it runs under `node --test`.
 *
 * createWorld() builds a level; step() advances it by one 60 Hz frame. Values such as speeds, fire rates
 * and lifespans are the C++ game's, in pixels and frames. Sounds are queued in world.sounds for the caller.
 */

export const TILE = 64
export const VIEW = { width: 1280, height: 768 }
export const HEALTH = { easy: 3, normal: 2, hard: 1 }
export const TIME_SLOW_MAX = 300
export const ITEMS = ["speed", "shield", "rage", "ammo"]

const SLOW_SPEED = 0.2
const INVINCIBLE_FRAMES = 45
const POWERUP_FRAMES = 300
const SHIELD_HITS = 5
const DASH_FRAMES = 10
const DASH_SPEED = 3
const INTERACT_RADIUS = 48
const PATROL_SIGHT = 640
const CHASE_SPEED = 2
const STEERING = 0.1
const EXPLOSION_SIZE = 128
const EXPLOSION_FRAMES = 40
const BLOCKED = 1000
const UNVISITED = -1

/** `npcRate` is how many frames an enemy waits between shots; `hitbox` is half the bullet's collision size. */
export const WEAPONS = {
  Pistol: { damage: 1, life: 120, speed: 10, mag: 10, rate: 20, npcRate: 60, range: 400, sound: "pistol" },
  Shotgun: { damage: 1, life: 60, speed: 10, mag: 5, rate: 30, npcRate: 30, range: 240, pellets: 5, sound: "shotgun" },
  SMG: { damage: 1, life: 90, speed: 14, mag: 30, rate: 5, npcRate: 11, range: 320, sound: "smg" },
  GrenadeLauncher: {
    damage: 3, life: 90, speed: 4, mag: 6, rate: 60, npcRate: 60, range: 280, sound: "grenade_launch",
    bounces: true, explodes: true, sprite: "BulletGrenadeLauncher", size: 16,
  },
}

const PICKUP_ITEMS = { SpeedPickup: "speed", ShieldPickup: "shield", RagePickup: "rage", UnlimitedAmmoPickup: "ammo" }
const DROP_OFFSETS = [[64, 0], [-64, 0], [0, 64], [0, -64], [64, 64], [-64, 64], [64, -64], [-64, -64]]
const NEIGHBOURS = [[0, -1], [-1, 0], [1, 0], [0, 1]]

const clamp = (value, min, max) => Math.max(min, Math.min(max, value))
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const overlaps = (a, aHalf, b, bHalf) => Math.abs(a.x - b.x) < aHalf + bHalf && Math.abs(a.y - b.y) < aHalf + bHalf

export function createWorld(level, difficulty = "normal", random = Math.random) {
  const { grid } = level
  const cells = grid.width * grid.height
  const world = {
    random,
    frame: 0,
    nextId: 0,
    grid,
    status: "playing", // "playing" | "dead" | "won"
    sounds: [],
    blocksMove: new Uint8Array(cells),
    blocksVision: new Uint8Array(cells),
    /** Steps to the player for every tile, or BLOCKED / UNVISITED. */
    distances: new Int16Array(cells).fill(UNVISITED),
    fieldGoal: -1,
    fieldRuns: 0,
    timeScale: 1,
    timeSlowLeft: TIME_SLOW_MAX,
    camera: { x: level.player.x, y: level.player.y },
    player: {
      x: level.player.x, y: level.player.y, vx: 0, vy: 0, angle: 0,
      half: level.player.size / 2, speed: level.player.speed,
      health: HEALTH[difficulty], maxHealth: HEALTH[difficulty],
      weapon: null, invincible: 0, dashLeft: 0, dashX: 0, dashY: 0,
      items: { speed: 0, shield: 0, rage: 0, ammo: 0 },
      active: { speed: 0, shield: 0, rage: 0, ammo: 0 },
    },
    nearbyWeapon: null,
    npcs: [],
    bullets: [],
    explosions: [],
    weapons: [],
    pickups: [],
    keys: level.keys.map(([name, x, y, id]) => ({ name, x, y, id })),
    doors: level.doors.map(([name, x, y, keyId]) => ({ name, x, y, keyId, open: keyId === -1 })),
    /** Cosmetic only: muzzle flashes, wrecks and debris. */
    flashes: [],
    corpses: [],
    splats: [],
    totalNpcs: level.npcs.length,
  }

  for (const [, x, y, , move, vision] of level.tiles) {
    if (move) world.blocksMove[cellAt(world, x, y)] = 1
    if (vision) world.blocksVision[cellAt(world, x, y)] = 1
  }
  for (const door of world.doors) {
    if (!door.open) setDoorSolid(world, door, 1)
  }
  for (const [name, x, y] of level.pickups) {
    if (WEAPONS[name]) world.weapons.push({ x, y, name, ammo: WEAPONS[name].mag })
    else world.pickups.push({ x, y, name })
  }
  for (const npc of level.npcs) {
    world.npcs.push({
      id: world.nextId++, name: npc.name, x: npc.x, y: npc.y, prevX: npc.x, prevY: npc.y, vx: 0, vy: 0, angle: 0,
      half: 16, health: npc.health, maxHealth: npc.health, damage: npc.damage, invincible: 0,
      weapon: { name: npc.weapon, ammo: WEAPONS[npc.weapon].mag, firedAt: 0 },
      mode: npc.patrol ? "patrol" : "follow", patrol: npc.patrol, patrolIndex: 0, speed: npc.speed,
      home: { x: npc.x, y: npc.y }, hasSeenPlayer: false, waypoint: null, waypointGoal: -1, pickedAt: 0,
      hitX: 0, hitY: 0,
    })
  }
  updateFlowField(world)
  return world
}

// --- Grid -------------------------------------------------------------------------------------------------

/** Index of the tile under a point, or -1 off the map. */
export function cellAt({ grid }, x, y) {
  const column = Math.floor(x / TILE) - grid.x
  const row = Math.floor(y / TILE) - grid.y
  return column < 0 || column >= grid.width || row < 0 || row >= grid.height ? -1 : row * grid.width + column
}

export function cellCenter({ grid }, cell) {
  return {
    x: ((cell % grid.width) + grid.x + 0.5) * TILE,
    y: (Math.floor(cell / grid.width) + grid.y + 0.5) * TILE,
  }
}

function setDoorSolid(world, door, solid) {
  const cell = cellAt(world, door.x, door.y)
  world.blocksMove[cell] = solid
  world.blocksVision[cell] = solid
}

/** Calls visit(centerX, centerY) for each solid tile touching a box; stops early if it returns true. */
function eachSolidNear(world, x, y, half, visit) {
  const { grid } = world
  for (let row = Math.floor((y - half) / TILE); row <= Math.floor((y + half) / TILE); row += 1) {
    for (let column = Math.floor((x - half) / TILE); column <= Math.floor((x + half) / TILE); column += 1) {
      const gx = column - grid.x
      const gy = row - grid.y
      if (gx < 0 || gx >= grid.width || gy < 0 || gy >= grid.height) continue
      if (world.blocksMove[gy * grid.width + gx] && visit((column + 0.5) * TILE, (row + 0.5) * TILE)) return true
    }
  }
  return false
}

/** Does a segment touch the box from (left, top) to one tile right and down? */
function segmentHitsTile(ax, ay, bx, by, left, top) {
  let near = 0
  let far = 1
  for (const [start, delta, min] of [[ax, bx - ax, left], [ay, by - ay, top]]) {
    if (delta === 0) {
      if (start < min || start > min + TILE) return false
      continue
    }
    const t1 = (min - start) / delta
    const t2 = (min + TILE - start) / delta
    near = Math.max(near, Math.min(t1, t2))
    far = Math.min(far, Math.max(t1, t2))
    if (near > far) return false
  }
  return true
}

/** The ray cast behind sight, shots and shortcuts: is the straight line free of blocking tiles? */
export function lineClear(world, ax, ay, bx, by, blocking = world.blocksMove) {
  const { grid } = world
  const minColumn = Math.max(0, Math.floor(Math.min(ax, bx) / TILE) - grid.x)
  const maxColumn = Math.min(grid.width - 1, Math.floor(Math.max(ax, bx) / TILE) - grid.x)
  const minRow = Math.max(0, Math.floor(Math.min(ay, by) / TILE) - grid.y)
  const maxRow = Math.min(grid.height - 1, Math.floor(Math.max(ay, by) / TILE) - grid.y)
  for (let row = minRow; row <= maxRow; row += 1) {
    for (let column = minColumn; column <= maxColumn; column += 1) {
      if (!blocking[row * grid.width + column]) continue
      if (segmentHitsTile(ax, ay, bx, by, (column + grid.x) * TILE, (row + grid.y) * TILE)) return false
    }
  }
  return true
}

const canSee = (world, from, to) => lineClear(world, from.x, from.y, to.x, to.y, world.blocksVision)

/** A shortcut only counts if the centre line and both side lines are clear, so enemies don't clip corners. */
export function canWalk(world, from, to, half) {
  const length = distance(from, to)
  if (length === 0) return true
  const sideX = (-(to.y - from.y) / length) * (half - 2)
  const sideY = ((to.x - from.x) / length) * (half - 2)
  return [0, 1, -1].every((side) =>
    lineClear(world, from.x + sideX * side, from.y + sideY * side, to.x + sideX * side, to.y + sideY * side))
}

/** Would this weapon's bullet reach the target without its corners touching a wall? */
function shotClear(world, from, to, weapon) {
  const half = (WEAPONS[weapon].size ?? 32) / 2 - 2
  return [[-half, -half], [half, -half], [-half, half], [half, half]].every(([dx, dy]) =>
    lineClear(world, from.x + dx, from.y + dy, to.x + dx, to.y + dy))
}

// --- Pathfinding ------------------------------------------------------------------------------------------

/** One breadth-first search out from the player gives every tile its distance. Reruns only on a new tile. */
export function updateFlowField(world) {
  const goal = cellAt(world, world.player.x, world.player.y)
  if (goal === -1 || goal === world.fieldGoal) return
  const { distances, blocksMove, grid } = world
  world.fieldGoal = goal
  world.fieldRuns += 1
  for (let cell = 0; cell < distances.length; cell += 1) distances[cell] = blocksMove[cell] ? BLOCKED : UNVISITED

  distances[goal] = 0
  const queue = [goal]
  for (let head = 0; head < queue.length; head += 1) {
    const cell = queue[head]
    for (const next of neighboursOf(grid, cell)) {
      if (distances[next] !== UNVISITED) continue
      distances[next] = distances[cell] + 1
      queue.push(next)
    }
  }
}

function neighboursOf(grid, cell) {
  const column = cell % grid.width
  const row = Math.floor(cell / grid.width)
  const found = []
  for (const [dx, dy] of NEIGHBOURS) {
    const x = column + dx
    const y = row + dy
    if (x >= 0 && x < grid.width && y >= 0 && y < grid.height) found.push(y * grid.width + x)
  }
  return found
}

/** The neighbour one step closer to the player, or -1 at the player or when cut off. */
export function downhill(world, cell) {
  const { distances } = world
  let best = -1
  let bestDistance = distances[cell]
  if (bestDistance <= 0 || bestDistance === BLOCKED) return -1
  for (const next of neighboursOf(world.grid, cell)) {
    if (distances[next] !== UNVISITED && distances[next] < bestDistance) {
      best = next
      bestDistance = distances[next]
    }
  }
  return best
}

/** Walk downhill, then skip ahead to the farthest tile on that path reachable in a straight line. */
function pickWaypoint(world, npc, start) {
  let waypoint = null
  for (let cell = downhill(world, start); cell !== -1; cell = downhill(world, cell)) {
    const center = cellCenter(world, cell)
    if (!canWalk(world, npc, center, npc.half)) break
    waypoint = center
  }
  return waypoint
}

// --- Enemies ----------------------------------------------------------------------------------------------

/** Ease velocity toward the target direction instead of snapping to it. */
function steer(npc, target, speed) {
  const length = distance(npc, target)
  if (length === 0) return
  npc.vx += (((target.x - npc.x) / length) * speed - npc.vx) * STEERING
  npc.vy += (((target.y - npc.y) / length) * speed - npc.vy) * STEERING
}

const face = (entity, target) => { entity.angle = Math.atan2(target.y - entity.y, target.x - entity.x) }
const readyToFire = (world, npc) => world.frame > npc.weapon.firedAt + WEAPONS[npc.weapon.name].npcRate
const inRange = (world, npc) =>
  distance(npc, world.player) <= WEAPONS[npc.weapon.name].range && shotClear(world, npc, world.player, npc.weapon.name)

function followPlayer(world, npc) {
  const { player } = world
  if (npc.hasSeenPlayer) face(npc, player)
  // Once an enemy has seen you, it never forgets.
  else if (canSee(world, npc, player)) npc.hasSeenPlayer = true

  if (!npc.hasSeenPlayer) {
    if (distance(npc, npc.home) <= 5) {
      npc.vx = 0
      npc.vy = 0
    } else {
      steer(npc, npc.home, npc.speed)
    }
    return
  }

  if (inRange(world, npc)) {
    // Steering toward a standstill slows down smoothly instead of stopping dead.
    npc.vx *= 1 - STEERING
    npc.vy *= 1 - STEERING
    npc.waypoint = null
    if (readyToFire(world, npc)) shoot(world, npc, player)
    return
  }

  let target = player
  if (canWalk(world, npc, player, npc.half)) {
    npc.waypoint = null
  } else {
    const cell = cellAt(world, npc.x, npc.y)
    if (cell === -1) return
    // Stuck: head back to the middle of the tile, which puts it on the path again.
    if (world.frame - npc.pickedAt > 30 && Math.hypot(npc.x - npc.prevX, npc.y - npc.prevY) < 0.1) {
      npc.waypoint = cellCenter(world, cell)
      npc.waypointGoal = world.fieldGoal
      npc.pickedAt = world.frame
    }
    // Enemies take turns re-planning, so they don't all do it on the same frame.
    const myTurn = (world.frame + npc.id) % 15 === 0
    const reached = npc.waypoint && distance(npc, npc.waypoint) <= npc.speed + 1
    if (reached || (myTurn && (!npc.waypoint || npc.waypointGoal !== world.fieldGoal))) {
      npc.waypoint = pickWaypoint(world, npc, cell)
      if (npc.waypoint) {
        npc.waypointGoal = world.fieldGoal
        npc.pickedAt = world.frame
      }
    }
    target = npc.waypoint ?? player
  }
  steer(npc, target, npc.speed)
}

function patrol(world, npc) {
  const { player } = world
  if (distance(npc, player) <= PATROL_SIGHT && canSee(world, npc, player)) {
    npc.mode = "follow"
    npc.hasSeenPlayer = true
    npc.speed = CHASE_SPEED
    npc.home = { x: npc.x, y: npc.y }
    return
  }
  const next = (npc.patrolIndex + 1) % npc.patrol.length
  const target = { x: npc.patrol[next][0], y: npc.patrol[next][1] }
  const length = distance(npc, target)
  if (length <= 5) {
    npc.patrolIndex = next
    return
  }
  npc.vx = ((target.x - npc.x) / length) * npc.speed
  npc.vy = ((target.y - npc.y) / length) * npc.speed
  face(npc, target)
}

// --- Shooting ---------------------------------------------------------------------------------------------

function shoot(world, shooter, target) {
  const { player } = world
  const fromPlayer = shooter === player
  const { name } = shooter.weapon
  const weapon = WEAPONS[name]
  const angle = Math.atan2(target.y - shooter.y, target.x - shooter.x)
  // Enemies fire slower bullets, so there is time to read them.
  const speed = weapon.speed * (fromPlayer ? 1 : 0.5)
  const pellets = weapon.pellets ?? 1

  for (let i = 0; i < pellets; i += 1) {
    const direction = angle + (i - (pellets - 1) / 2) * (Math.PI / 16)
    world.bullets.push({
      x: shooter.x + 15 * Math.cos(angle), y: shooter.y + 15 * Math.sin(angle),
      vx: speed * Math.cos(direction), vy: speed * Math.sin(direction), angle: direction,
      half: ((weapon.size ?? 32) * 0.35) / 2, life: weapon.life, fromPlayer,
      damage: weapon.damage * (fromPlayer && player.active.rage ? 2 : 1),
      bounces: weapon.bounces, explodes: weapon.explodes, sprite: weapon.sprite ?? "Bullet",
    })
  }
  world.flashes.push({ x: shooter.x + 36 * Math.cos(angle), y: shooter.y + 36 * Math.sin(angle), angle, age: 0 })
  world.sounds.push(weapon.sound)
  shooter.weapon.firedAt = world.frame
  if (fromPlayer && !player.active.ammo) shooter.weapon.ammo -= 1
}

function explode(world, { x, y, damage, fromPlayer }) {
  world.explosions.push({ x, y, damage, fromPlayer, age: 0, particles: burst(world, 160, 0, Math.PI, 1, 2) })
  world.sounds.push("explosion")
}

/** Particle directions and speeds for a burst; the renderer works out where they are from their age. */
function burst({ random }, count, direction, spread, minSpeed, maxSpeed) {
  return Array.from({ length: count }, () => {
    const angle = direction + (random() * 2 - 1) * spread
    const speed = minSpeed + random() * (maxSpeed - minSpeed)
    return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, shade: random(), life: 0.5 + random() * 0.5 }
  })
}

function hurtPlayer(world, damage) {
  const { player } = world
  if (player.invincible > 0) return
  player.health -= damage
  player.invincible = INVINCIBLE_FRAMES
  world.sounds.push("player_hurt")
}

/** The shield is an arc held 20px in front of the player, 32 wide and 64 tall before it turns with them. */
function hitsShield(player, bullet) {
  const cos = Math.cos(player.angle)
  const sin = Math.sin(player.angle)
  const dx = bullet.x - (player.x + cos * 20)
  const dy = bullet.y - (player.y + sin * 20)
  return Math.abs(dx * cos + dy * sin) <= 16 + bullet.half && Math.abs(dy * cos - dx * sin) <= 32 + bullet.half
}

function updateBullets(world) {
  const { player } = world
  world.bullets = world.bullets.filter((bullet) => {
    if (bullet.life <= 0) {
      if (bullet.explodes) explode(world, bullet)
      return false
    }
    bullet.life -= world.timeScale

    if (!bullet.fromPlayer && player.active.shield > 0 && hitsShield(player, bullet)) {
      player.active.shield -= 1
      world.sounds.push("shield_reflect")
      return false
    }

    const targets = bullet.fromPlayer ? world.npcs : [player]
    const target = targets.find((entity) => entity.health > 0 && overlaps(bullet, bullet.half, entity, entity.half))
    if (target) {
      if (bullet.fromPlayer) {
        target.health -= bullet.damage
        target.hitX = bullet.vx
        target.hitY = bullet.vy
        if (target.health > 0) world.sounds.push("robot_hit")
      } else {
        hurtPlayer(world, bullet.damage)
      }
      if (bullet.explodes) explode(world, bullet)
      return false
    }

    const hitWall = eachSolidNear(world, bullet.x, bullet.y, bullet.half, (x, y) => {
      if (!bullet.bounces) return true
      const overlapX = bullet.half + TILE / 2 - Math.abs(bullet.x - x)
      const overlapY = bullet.half + TILE / 2 - Math.abs(bullet.y - y)
      if (overlapX <= 0 || overlapY <= 0) return false
      // Reflect off the nearest face and push out, always away from the wall.
      if (overlapX > overlapY) {
        const away = Math.sign(bullet.y - y) || 1
        bullet.vy = Math.abs(bullet.vy) * away
        bullet.y += overlapY * away
      } else {
        const away = Math.sign(bullet.x - x) || 1
        bullet.vx = Math.abs(bullet.vx) * away
        bullet.x += overlapX * away
      }
      world.sounds.push("grenade_bounce")
      return false
    })
    return !hitWall
  })
}

function updateExplosions(world) {
  for (const explosion of world.explosions) {
    explosion.age += 1
    for (const npc of world.npcs) {
      // Enemies aren't hurt by each other's grenades.
      if (!explosion.fromPlayer || npc.invincible > 0) continue
      if (!overlaps(explosion, EXPLOSION_SIZE / 2, npc, npc.half)) continue
      npc.health -= explosion.damage
      npc.invincible = INVINCIBLE_FRAMES
      npc.hitX = npc.x - explosion.x
      npc.hitY = npc.y - explosion.y
    }
    if (overlaps(explosion, EXPLOSION_SIZE / 2, world.player, world.player.half)) hurtPlayer(world, explosion.damage)
  }
  world.explosions = world.explosions.filter(({ age }) => age < EXPLOSION_FRAMES)
}

// --- Movement and pickups ---------------------------------------------------------------------------------

/** Push an entity out of solid tiles along whichever axis overlaps least. */
function pushOutOfWalls(world, entity) {
  eachSolidNear(world, entity.x, entity.y, entity.half, (x, y) => {
    const overlapX = entity.half + TILE / 2 - Math.abs(entity.x - x)
    const overlapY = entity.half + TILE / 2 - Math.abs(entity.y - y)
    if (overlapX <= 0 || overlapY <= 0) return false
    if (overlapX > overlapY) entity.y += entity.y > y ? overlapY : -overlapY
    else entity.x += entity.x > x ? overlapX : -overlapX
    return false
  })
}

function movePlayer(world, input) {
  const { player, timeScale } = world
  let x = (input.right ? 1 : 0) - (input.left ? 1 : 0)
  let y = (input.down ? 1 : 0) - (input.up ? 1 : 0)
  const length = Math.hypot(x, y)
  if (length > 0) {
    x /= length
    y /= length
  }
  if (input.dash && player.dashLeft <= 0 && length > 0) {
    player.dashLeft = DASH_FRAMES
    player.dashX = x
    player.dashY = y
    world.sounds.push("dash")
  }
  const speed = player.speed * (player.active.speed ? 1.5 : 1)
  player.vx = x * speed
  player.vy = y * speed
  if (player.dashLeft > 0) {
    player.vx = player.dashX * player.speed * DASH_SPEED
    player.vy = player.dashY * player.speed * DASH_SPEED
    player.dashLeft = Math.max(0, player.dashLeft - timeScale)
  }
  player.x += player.vx * timeScale
  player.y += player.vy * timeScale
}

function collect(world, input) {
  const { player } = world
  world.pickups = world.pickups.filter((pickup) => {
    if (!overlaps(player, player.half, pickup, 16)) return true
    if (pickup.name === "Heart") {
      if (player.health >= player.maxHealth) return true
      player.health += 1
    } else {
      player.items[PICKUP_ITEMS[pickup.name]] += 1
    }
    world.sounds.push("powerup_pickup")
    return false
  })

  world.keys = world.keys.filter((key) => {
    if (!overlaps(player, player.half, key, 28)) return true
    for (const door of world.doors) {
      if (door.keyId !== key.id) continue
      door.open = true
      setDoorSolid(world, door, 0)
    }
    world.fieldGoal = -1 // the map changed, so the flow field has to rerun
    world.sounds.push("powerup_pickup")
    return false
  })

  world.nearbyWeapon = null
  let closest = INTERACT_RADIUS
  for (const weapon of world.weapons) {
    const away = distance(player, weapon)
    if (away <= closest) {
      closest = away
      world.nearbyWeapon = weapon
    }
  }
  if (input.interact && world.nearbyWeapon) {
    const { name, ammo } = world.nearbyWeapon
    player.weapon = { name, ammo, firedAt: -Infinity }
    world.weapons = world.weapons.filter((weapon) => weapon !== world.nearbyWeapon)
    world.nearbyWeapon = null
    world.sounds.push("weapon_pickup")
  }
}

/** Uses an item from the inventory. Returns false if there is none. */
function activateItem(world, item) {
  const { player } = world
  if (player.items[item] <= 0) return false
  player.items[item] -= 1
  player.active[item] = item === "shield" ? SHIELD_HITS : POWERUP_FRAMES
  world.sounds.push("powerup_pickup")
  return true
}

function removeDead(world) {
  world.npcs = world.npcs.filter((npc) => {
    if (npc.health > 0) return true
    world.corpses.push({ x: npc.x, y: npc.y, angle: npc.angle, name: npc.name, age: 0 })
    world.splats.push({
      x: npc.x, y: npc.y, age: 0,
      particles: burst(world, 128, Math.atan2(npc.hitY, npc.hitX), Math.PI / 9, 0, 12),
    })
    // Drops its weapon with 75 to 100% of the magazine, beside the wreck if there is room.
    const spot = DROP_OFFSETS.map(([dx, dy]) => ({ x: npc.x + dx, y: npc.y + dy }))
      .find(({ x, y }) => !eachSolidNear(world, x, y, 16, () => true)) ?? npc
    const ammo = Math.max(1, Math.floor(npc.weapon.ammo * (0.75 + world.random() * 0.25)))
    world.weapons.push({ x: spot.x, y: spot.y, name: npc.weapon.name, ammo })
    world.sounds.push("robot_destroyed")
    return false
  })
}

function updateTimeSlow(world, input) {
  if (input.timeSlow && (world.timeScale !== 1 || world.timeSlowLeft > 0)) {
    world.timeScale = world.timeScale === 1 ? SLOW_SPEED : 1
    world.sounds.push("time_slow")
  }
  if (world.timeScale !== 1) {
    world.timeSlowLeft -= 1
    if (world.timeSlowLeft <= 0) world.timeScale = 1
  } else if (world.timeSlowLeft < TIME_SLOW_MAX) {
    world.timeSlowLeft += 1
  }
}

// --- Frame ------------------------------------------------------------------------------------------------

/**
 * Advances one frame. `input` holds up/down/left/right/shoot (held), dash/interact/timeSlow (true for one
 * frame), item (a name from ITEMS, or null), and aimX/aimY: the pointer relative to the middle of the view.
 */
export function step(world, input) {
  const { player } = world
  if (world.status !== "playing") return
  world.frame += 1

  updateTimeSlow(world, input)
  if (input.item) activateItem(world, input.item)

  for (const npc of world.npcs) {
    if (npc.mode === "patrol") patrol(world, npc)
    else followPlayer(world, npc)
  }

  const aim = { x: world.camera.x + input.aimX, y: world.camera.y + input.aimY }
  if (distance(player, aim) > 0) face(player, aim)
  movePlayer(world, input)
  for (const npc of world.npcs) {
    npc.prevX = npc.x
    npc.prevY = npc.y
    npc.x += npc.vx * world.timeScale
    npc.y += npc.vy * world.timeScale
  }
  for (const bullet of world.bullets) {
    bullet.x += bullet.vx * world.timeScale
    bullet.y += bullet.vy * world.timeScale
  }

  if (input.shoot && player.weapon && world.frame > player.weapon.firedAt + WEAPONS[player.weapon.name].rate) {
    shoot(world, player, aim)
    if (player.weapon.ammo <= 0) player.weapon = null
  }

  updateBullets(world)
  updateExplosions(world)
  pushOutOfWalls(world, player)
  collect(world, input)
  for (const npc of world.npcs) {
    pushOutOfWalls(world, npc)
    if (npc.health > 0 && overlaps(player, player.half, npc, npc.half)) hurtPlayer(world, npc.damage)
    npc.invincible = Math.max(0, npc.invincible - 1)
  }
  removeDead(world)

  player.invincible = Math.max(0, player.invincible - 1)
  for (const item of ["speed", "rage", "ammo"]) player.active[item] = Math.max(0, player.active[item] - 1)
  for (const flash of world.flashes) flash.age += world.timeScale
  world.flashes = world.flashes.filter(({ age }) => age < 8)
  for (const corpse of world.corpses) corpse.age += world.timeScale
  for (const splat of world.splats) splat.age += 1

  updateFlowField(world)
  // The view leans 15% of the way toward the pointer.
  world.camera.x = player.x + (aim.x - player.x) * 0.15
  world.camera.y = player.y + (aim.y - player.y) * 0.15

  if (player.health <= 0) {
    player.health = 0
    world.status = "dead"
  } else if (world.doors.some((door) => door.keyId === -1 && overlaps(player, player.half, door, TILE / 2))) {
    world.status = "won"
  }
}

export const emptyInput = () => ({
  up: false, down: false, left: false, right: false, shoot: false,
  dash: false, interact: false, timeSlow: false, item: null, aimX: 0, aimY: 0,
})

/** What to do next, for the objective line. */
export function objective({ keys }) {
  if (keys.some(({ id }) => id === 1)) return "Find the amber keycard"
  if (keys.some(({ id }) => id === 2)) return "Get through the amber gate and find the violet keycard"
  return "Get through the violet gate to the exit"
}

/** 0 to 1 position along the time slow meter. */
export const timeSlowRatio = ({ timeSlowLeft }) => clamp(timeSlowLeft / TIME_SLOW_MAX, 0, 1)
