import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { projects } from "../src/data/projects.js"
import * as blokus from "../src/games/blokus/engine.js"

const { PIECES, ORIENTATIONS, createGame, isValidPlacement, passTurn, placeMove, scoreOf } = blokus

/** Small seeded generator, so a failing game can be replayed. */
function seeded(seed) {
  let state = seed
  return () => {
    state = (state * 48271) % 2147483647
    return state / 2147483647
  }
}

test("the piece set has 21 pieces, 89 squares, and 91 orientations", () => {
  assert.equal(PIECES.length, 21)
  assert.equal(PIECES.reduce((sum, { cells }) => sum + cells.length, 0), 89)
  assert.equal(ORIENTATIONS.flat().length, 91)
})

test("rotating four times or flipping twice restores a piece", () => {
  for (const { cells } of PIECES) {
    assert.deepEqual([1, 2, 3, 4].reduce(blokus.rotate, cells), cells)
    assert.deepEqual(blokus.flip(blokus.flip(cells)), cells)
  }
})

test("the first piece must cover the player's own corner", () => {
  const game = createGame()
  const [{ cells }] = PIECES
  blokus.START_CORNERS.forEach(([row, col], player) => {
    assert.ok(isValidPlacement(game, player, cells, row, col))
    assert.ok(!isValidPlacement(game, (player + 1) % 4, cells, row, col))
  })
  assert.ok(!isValidPlacement(game, 0, cells, 5, 5))
})

test("later pieces touch at a corner, never an edge, and stay on the board", () => {
  const domino = PIECES[1].cells
  const game = placeMove(createGame(), { piece: 1, cells: domino, row: 0, col: 0 })
  const mono = PIECES[0].cells
  assert.ok(isValidPlacement(game, 0, mono, 1, 2))
  assert.ok(!isValidPlacement(game, 0, mono, 0, 2), "shares an edge")
  assert.ok(!isValidPlacement(game, 0, mono, 0, 0), "overlaps")
  assert.ok(!isValidPlacement(game, 0, mono, 5, 5), "not connected")
  assert.ok(!isValidPlacement(game, 0, mono, -1, 2), "off the board")
  assert.deepEqual(blokus.openCorners(game, 0), [[1, 2]])
})

test("illegal and repeated pieces are rejected", () => {
  assert.throws(() => placeMove(createGame(), { piece: 0, cells: PIECES[0].cells, row: 9, col: 9 }))
  let game = placeMove(createGame(), { piece: 0, cells: PIECES[0].cells, row: 0, col: 0 })
  for (let i = 0; i < 3; i += 1) game = passTurn(game)
  assert.throws(() => placeMove(game, { piece: 0, cells: PIECES[0].cells, row: 1, col: 1 }))
})

test("scores count unplaced squares and the finishing bonuses", () => {
  const all = PIECES.map(() => true)
  assert.equal(scoreOf(createGame().players[0]), -89)
  assert.equal(scoreOf({ used: all, lastPiece: 5 }), 15)
  assert.equal(scoreOf({ used: all, lastPiece: 0 }), 20)
})

test("four passes in a row end the game", () => {
  let game = createGame()
  for (let i = 0; i < 3; i += 1) game = passTurn(game)
  assert.ok(!game.gameOver)
  assert.ok(passTurn(game).gameOver)
})

test("computers play full games that end with consistent boards", () => {
  for (const [seed, difficulties] of [[1, ["easy"]], [2, ["hard"]], [3, ["hard", "easy"]]]) {
    const random = seeded(seed)
    let game = createGame()
    let turns = 0
    while (!game.gameOver) {
      const player = game.current
      const move = blokus.chooseComputerMove(game, player, difficulties[player % difficulties.length], random)
      game = move ? placeMove(game, move) : passTurn(game)
      turns += 1
      assert.ok(turns < 200, "game should finish")
    }
    game.players.forEach((state, player) => {
      const placed = PIECES.reduce((sum, { cells }, i) => sum + (state.used[i] ? cells.length : 0), 0)
      assert.equal(game.board.flat().filter((owner) => owner === player + 1).length, placed)
      assert.ok(!blokus.hasLegalMove(game, player))
    })
    assert.ok(blokus.winnersOf(game).length > 0)
  }
})

test("every playable project points at a registered game", () => {
  const registry = readFileSync(new URL("../src/games/index.js", import.meta.url), "utf8")
  for (const { slug, play } of projects) {
    if (!play) continue
    assert.match(registry, new RegExp(`^  "?${play.game}"?:`, "m"), `${slug} uses unknown game "${play.game}"`)
    assert.ok(play.intro?.trim(), `${slug} needs a play intro`)
  }
})
