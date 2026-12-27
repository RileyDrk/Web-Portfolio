/**
 * Blokus rules and computer players, ported from the Java course project
 * (GameController.java, Piece.java, Player.java). No DOM or React in here, so it runs under `node --test`.
 *
 * Game states are never mutated: placeMove() and passTurn() return a new state.
 */

export const GRID_SIZE = 20
export const PLAYER_COUNT = 4

/** Each player's first piece must cover their corner: [row, col]. */
export const START_CORNERS = [[0, 0], [0, 19], [19, 19], [19, 0]]

export const PIECES = [
  { name: "Monomino", cells: [[0, 0]] },
  { name: "Domino", cells: [[0, 0], [0, 1]] },
  { name: "Tromino I", cells: [[0, 0], [0, 1], [0, 2]] },
  { name: "Tromino L", cells: [[0, 0], [1, 0], [1, 1]] },
  { name: "Tetromino I", cells: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  { name: "Tetromino O", cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  { name: "Tetromino T", cells: [[0, 0], [0, 1], [0, 2], [1, 1]] },
  { name: "Tetromino L", cells: [[0, 0], [1, 0], [2, 0], [2, 1]] },
  { name: "Tetromino S", cells: [[0, 1], [0, 2], [1, 0], [1, 1]] },
  { name: "Pentomino I", cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]] },
  { name: "Pentomino L", cells: [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1]] },
  { name: "Pentomino Y", cells: [[0, 1], [1, 0], [1, 1], [2, 1], [3, 1]] },
  { name: "Pentomino N", cells: [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1]] },
  { name: "Pentomino P", cells: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0]] },
  { name: "Pentomino U", cells: [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2]] },
  { name: "Pentomino V", cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]] },
  { name: "Pentomino W", cells: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]] },
  { name: "Pentomino X", cells: [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]] },
  { name: "Pentomino Z", cells: [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]] },
  { name: "Pentomino F", cells: [[0, 1], [0, 2], [1, 0], [1, 1], [2, 1]] },
  { name: "Pentomino T", cells: [[0, 0], [0, 1], [0, 2], [1, 1], [2, 1]] },
]

const EDGES = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const DIAGONALS = [[-1, -1], [-1, 1], [1, -1], [1, 1]]

const onBoard = (row, col) => row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE

/** Shift cells so the smallest row and column are 0. */
function normalize(cells) {
  const minRow = Math.min(...cells.map(([row]) => row))
  const minCol = Math.min(...cells.map(([, col]) => col))
  return cells.map(([row, col]) => [row - minRow, col - minCol])
}

/** 90 degrees clockwise. */
export const rotate = (cells) => normalize(cells.map(([row, col]) => [col, -row]))

/** Mirror left to right. */
export const flip = (cells) => normalize(cells.map(([row, col]) => [row, -col]))

/** The distinct ways to turn a piece: 1 for the X, up to 8 for the F. */
function orientationsOf(cells) {
  const seen = new Map()
  for (const start of [cells, flip(cells)]) {
    let current = start
    for (let turn = 0; turn < 4; turn += 1) {
      const key = current.map(([row, col]) => row * 5 + col).sort((a, b) => a - b).join()
      if (!seen.has(key)) seen.set(key, current)
      current = rotate(current)
    }
  }
  return [...seen.values()]
}

export const ORIENTATIONS = PIECES.map(({ cells }) => orientationsOf(cells))

export function createGame() {
  return {
    /** 0 is empty, otherwise player index + 1. */
    board: Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0)),
    players: Array.from({ length: PLAYER_COUNT }, () => ({
      used: PIECES.map(() => false),
      lastPiece: null,
    })),
    current: 0,
    passesInARow: 0,
    lastMove: null,
    gameOver: false,
  }
}

/** Pieces may touch your own only at corners, never along an edge. The first covers your start corner. */
export function isValidPlacement(game, player, cells, row, col) {
  const { board } = game
  const own = player + 1
  const firstMove = game.players[player].lastPiece === null
  const [startRow, startCol] = START_CORNERS[player]
  let connected = false

  for (const [cellRow, cellCol] of cells) {
    const r = row + cellRow
    const c = col + cellCol
    if (!onBoard(r, c) || board[r][c] !== 0) return false
    if (EDGES.some(([dr, dc]) => board[r + dr]?.[c + dc] === own)) return false
    if (firstMove) {
      if (r === startRow && c === startCol) connected = true
    } else if (!connected) {
      connected = DIAGONALS.some(([dr, dc]) => board[r + dr]?.[c + dc] === own)
    }
  }
  return connected
}

function* eachLegalMove(game, player) {
  for (let piece = 0; piece < PIECES.length; piece += 1) {
    if (game.players[player].used[piece]) continue
    for (const cells of ORIENTATIONS[piece]) {
      for (let row = 0; row < GRID_SIZE; row += 1) {
        for (let col = 0; col < GRID_SIZE; col += 1) {
          if (isValidPlacement(game, player, cells, row, col)) yield { piece, cells, row, col }
        }
      }
    }
  }
}

export const legalMoves = (game, player) => [...eachLegalMove(game, player)]
export const hasLegalMove = (game, player) => !eachLegalMove(game, player).next().done

/** Empty cells a player could build from: their start corner, or cells touching their pieces only diagonally. */
export function openCorners(game, player) {
  if (game.players[player].lastPiece === null) {
    const [row, col] = START_CORNERS[player]
    return game.board[row][col] === 0 ? [[row, col]] : []
  }
  const own = player + 1
  const touches = (row, col, directions) => directions.some(([dr, dc]) => game.board[row + dr]?.[col + dc] === own)
  const corners = []
  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      if (game.board[row][col] === 0 && touches(row, col, DIAGONALS) && !touches(row, col, EDGES)) {
        corners.push([row, col])
      }
    }
  }
  return corners
}

/** Places a legal move for the current player and hands over the turn. */
export function placeMove(game, { piece, cells, row, col }) {
  const player = game.current
  if (game.gameOver || game.players[player].used[piece] || !isValidPlacement(game, player, cells, row, col)) {
    throw new Error("Illegal Blokus move")
  }
  const placed = cells.map(([r, c]) => [row + r, col + c])
  const board = game.board.map((line) => [...line])
  for (const [r, c] of placed) board[r][c] = player + 1

  return {
    ...game,
    board,
    players: game.players.map((state, index) =>
      index === player
        ? { used: state.used.map((used, i) => used || i === piece), lastPiece: piece }
        : state,
    ),
    current: (player + 1) % PLAYER_COUNT,
    passesInARow: 0,
    lastMove: { player, cells: placed },
  }
}

/** The game ends once all four players pass in a row. */
export function passTurn(game) {
  const passesInARow = game.passesInARow + 1
  if (passesInARow >= PLAYER_COUNT) return { ...game, passesInARow, gameOver: true }
  return { ...game, passesInARow, current: (game.current + 1) % PLAYER_COUNT }
}

/** Minus one per unplaced square; +15 for placing everything, and +5 more if the single square went last. */
export function scoreOf({ used, lastPiece }) {
  const left = PIECES.reduce((sum, { cells }, i) => sum + (used[i] ? 0 : cells.length), 0)
  if (left > 0) return -left
  return lastPiece === 0 ? 20 : 15
}

/** Indexes of the players sharing the top score. */
export function winnersOf(game) {
  const scores = game.players.map(scoreOf)
  const best = Math.max(...scores)
  return scores.flatMap((score, player) => (score === best ? [player] : []))
}

/**
 * The computer player heuristic: prefer big pieces, the middle of the board, squares that take away
 * rivals' corners, and squares that open new corners.
 */
export function evaluateMove(game, player, { cells, row, col }) {
  const center = GRID_SIZE / 2
  let score = cells.length * 5
  let blocked = 0
  let newCorners = 0

  for (const [cellRow, cellCol] of cells) {
    const r = row + cellRow
    const c = col + cellCol
    score += 20 - (Math.abs(center - r) + Math.abs(center - c))
    for (const [dr, dc] of DIAGONALS) {
      const occupant = game.board[r + dr]?.[c + dc]
      if (occupant === undefined) continue
      if (occupant === 0) newCorners += 1
      else if (occupant !== player + 1) blocked += 1
    }
  }
  return score + blocked * 15 + newCorners * 3
}

/** Highest scoring legal move, or null. Used by the hard computer and by hints. */
export function bestMove(game, player) {
  let best = null
  let bestScore = -Infinity
  for (const move of eachLegalMove(game, player)) {
    const score = evaluateMove(game, player, move)
    if (score > bestScore) {
      best = move
      bestScore = score
    }
  }
  return best
}

/** Easy plays any legal move; hard plays the best one. Null means the computer has to pass. */
export function chooseComputerMove(game, player, difficulty, random = Math.random) {
  if (difficulty !== "easy") return bestMove(game, player)
  const moves = legalMoves(game, player)
  return moves.length > 0 ? moves[Math.floor(random() * moves.length)] : null
}
