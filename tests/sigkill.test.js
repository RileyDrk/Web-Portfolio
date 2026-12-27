import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import test from "node:test"
import * as game from "../src/games/sigkill/engine.js"

const asset = (path) => new URL(`../src/games/sigkill/assets/${path}`, import.meta.url)
const level = JSON.parse(readFileSync(asset("level.json"), "utf8"))
const sprites = JSON.parse(readFileSync(asset("sprites.json"), "utf8"))
const input = (changes) => ({ ...game.emptyInput(), ...changes })

/** A 20 by 12 walled room with the player at the top left. */
function room({ walls = [], npcs = [], pickups = [], keys = [], doors = [] } = {}) {
  const tiles = []
  const add = (x, y) => tiles.push(["Wall", x * 64 + 32, y * 64 + 32, 0, 1, 1])
  for (let x = 0; x < 20; x += 1) { add(x, 0); add(x, 11) }
  for (let y = 1; y < 11; y += 1) { add(0, y); add(19, y) }
  for (const [x, y] of walls) add(x, y)
  return {
    grid: { x: 0, y: 0, width: 20, height: 12 },
    player: { x: 96, y: 96, size: 24, speed: 5 },
    tiles, npcs, pickups, keys, doors, backdrops: [],
  }
}
const bot = (x, y, extra) => ({ name: "PistolBot", x, y, health: 2, damage: 1, speed: 2, weapon: "Pistol", ...extra })
const run = (world, frames, changes) => { for (let i = 0; i < frames; i += 1) game.step(world, input(changes)) }

test("every sprite the level uses is in the sheet, and every sound is there", () => {
  for (const group of ["tiles", "pickups", "doors", "keys"]) {
    for (const [name] of level[group]) assert.ok(sprites[name], `Missing sprite ${name}`)
  }
  for (const { name } of level.npcs) {
    for (const suffix of ["", "Death", "Dead"]) assert.ok(sprites[name + suffix], `Missing sprite ${name}${suffix}`)
  }
  for (const [name, { sound }] of Object.entries(game.WEAPONS)) {
    assert.ok(sprites[name] && sprites[`Run${name}`] && sprites[`Stand${name}`], `Missing sprites for ${name}`)
    assert.ok(existsSync(asset(`sounds/${sound}.wav`)), `Missing sound ${sound}`)
  }
})

test("the level can be finished: start, amber key, violet key, exit", () => {
  const world = game.createWorld(level)
  const reach = ({ x, y }) => world.distances[game.cellAt(world, x, y)]
  const [amber, violet] = world.keys
  const exit = world.doors.find(({ keyId }) => keyId === -1)
  const standAt = ({ x, y }) => { Object.assign(world.player, { x, y, health: 99 }); game.step(world, input()) }

  assert.ok(reach(amber) > 0, "amber key reachable")
  assert.equal(reach(violet), -1, "violet key behind the amber gate")
  standAt(amber)
  assert.ok(reach(violet) > 0, "violet key reachable")
  assert.equal(reach(exit), -1, "exit behind the violet gate")
  standAt(violet)
  assert.ok(reach(exit) > 0, "exit reachable")
  standAt(exit)
  assert.equal(world.status, "won")
})

test("the flow field walks around walls and only reruns on a new tile", () => {
  const world = game.createWorld(room({ walls: [[3, 1], [3, 2], [3, 3]] }))
  const far = game.cellAt(world, 5 * 64, 96)
  assert.equal(world.distances[far], 10)
  assert.equal(world.distances[game.downhill(world, far)], 9)
  const runs = world.fieldRuns
  run(world, 1, { right: true })
  assert.equal(world.fieldRuns, runs)
  run(world, 12, { right: true })
  assert.ok(world.fieldRuns > runs)
})

test("walls block movement, sight, and shortcuts that are too narrow", () => {
  const world = game.createWorld(room({ walls: [[5, 1]] }))
  run(world, 200, { right: true })
  assert.equal(world.player.x, 5 * 64 - 12)
  assert.ok(!game.lineClear(world, 96, 96, 600, 96))
  assert.ok(game.lineClear(world, 96, 160, 600, 160))
  assert.ok(!game.canWalk(world, { x: 96, y: 132 }, { x: 600, y: 132 }, 16), "too close to the corner")
  assert.ok(game.canWalk(world, { x: 96, y: 160 }, { x: 600, y: 160 }, 16))
})

test("enemies wait until they see the player, then path around walls to them", () => {
  const walls = [[6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [6, 6], [6, 7], [6, 8], [6, 9]]
  const world = game.createWorld(room({ walls, npcs: [bot(1000, 96)] }))
  const [npc] = world.npcs
  run(world, 60)
  assert.ok(!npc.hasSeenPlayer)
  assert.equal(npc.x, 1000)
  npc.hasSeenPlayer = true
  world.player.health = 99
  run(world, 900)
  assert.ok(npc.x < 6 * 64, "came round the wall")
  assert.ok(world.player.health < 99, "and opened fire")
})

test("bullets kill, ammo runs out, and enemies drop their weapon", () => {
  const world = game.createWorld(room({ npcs: [bot(300, 96, { patrol: [[300, 96], [300, 96]] })], pickups: [["Pistol", 96, 96]] }))
  run(world, 1, { interact: true })
  assert.equal(world.player.weapon.name, "Pistol")
  run(world, 60, { shoot: true, aimX: 300 })
  assert.equal(world.npcs.length, 0)
  assert.equal(world.corpses.length, 1)
  assert.equal(world.weapons.length, 1)
  assert.ok(world.weapons[0].ammo >= 7 && world.weapons[0].ammo <= 10)
  run(world, 400, { shoot: true, aimX: 300 })
  assert.equal(world.player.weapon, null)
})

test("grenades bounce off walls and explode, hurting anyone close", () => {
  const world = game.createWorld(room({ pickups: [["GrenadeLauncher", 96, 96]] }))
  run(world, 1, { interact: true })
  run(world, 1, { shoot: true, aimX: -300 })
  run(world, 10)
  assert.ok(world.bullets[0].vx > 0, "bounced")
  run(world, 110)
  assert.equal(world.bullets.length, 0)
  assert.ok(world.sounds.includes("explosion"))
})

test("health follows difficulty, and hits give a moment of invincibility", () => {
  for (const [difficulty, health] of Object.entries(game.HEALTH)) {
    assert.equal(game.createWorld(level, difficulty).player.health, health)
  }
  const world = game.createWorld(room({ npcs: [bot(96, 96)] }), "normal")
  run(world, 10)
  assert.equal(world.player.health, 1)
  run(world, 120)
  assert.equal(world.status, "dead")
})

test("time slow drains, switches itself off, and refills", () => {
  const world = game.createWorld(room())
  run(world, 1, { timeSlow: true })
  assert.equal(world.timeScale, 0.2)
  run(world, game.TIME_SLOW_MAX)
  assert.equal(world.timeScale, 1)
  assert.ok(game.timeSlowRatio(world) < 0.05)
  run(world, game.TIME_SLOW_MAX)
  assert.equal(game.timeSlowRatio(world), 1)
})

test("the shield absorbs five hits from the front", () => {
  const world = game.createWorld(room({ npcs: [bot(400, 96)] }))
  world.player.items.shield = 1
  run(world, 1, { item: "shield", aimX: 300 })
  assert.equal(world.player.active.shield, 5)
  run(world, 200, { aimX: 300 })
  assert.ok(world.player.active.shield < 5)
  assert.equal(world.player.health, world.player.maxHealth)
})

test("random play on the real level stays inside the map", () => {
  let seed = 7
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const world = game.createWorld(level, "normal", random)
  let held = {}
  for (let i = 0; i < 6000; i += 1) {
    if (i % 40 === 0) {
      held = { up: random() < 0.4, down: random() < 0.5, left: random() < 0.4, right: random() < 0.6, shoot: random() < 0.7,
        aimX: random() * 1200 - 600, aimY: random() * 700 - 350 }
    }
    world.player.health = 99
    world.sounds.length = 0
    game.step(world, input({ ...held, dash: i % 90 === 0, interact: i % 15 === 0, timeSlow: i % 700 === 0 }))
    for (const entity of [world.player, ...world.npcs]) {
      const cell = game.cellAt(world, entity.x, entity.y)
      assert.ok(cell !== -1 && !world.blocksMove[cell], `inside a wall at frame ${i}`)
    }
  }
  assert.ok(world.npcs.some((npc) => npc.hasSeenPlayer))
})
