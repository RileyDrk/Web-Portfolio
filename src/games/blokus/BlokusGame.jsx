import { useEffect, useMemo, useRef, useState } from "react"
import { Check, FlipHorizontal2, Lightbulb, RotateCcw, RotateCw } from "lucide-react"
import {
  GRID_SIZE,
  PIECES,
  START_CORNERS,
  bestMove,
  chooseComputerMove,
  createGame,
  flip,
  hasLegalMove,
  isValidPlacement,
  openCorners,
  passTurn,
  placeMove,
  rotate,
  scoreOf,
  winnersOf,
} from "./engine"
import "./blokus.css"

const HUMAN = 0
const NAMES = ["You", "Computer 1", "Computer 2", "Computer 3"]
const COMPUTER_DELAY = 650
/** Once you are out of moves there is nothing to wait for, so the computers finish quickly. */
const FINISHING_DELAY = 200

const colorOf = (player) => `var(--blokus-${player + 1})`
const clamp = (value, max) => Math.max(0, Math.min(max, value))

/** Top-left square for a piece centred on the pointer, kept fully on the board. */
function originFor(cells, [row, col]) {
  const height = Math.max(...cells.map(([r]) => r)) + 1
  const width = Math.max(...cells.map(([, c]) => c)) + 1
  return [
    clamp(row - Math.floor((height - 1) / 2), GRID_SIZE - height),
    clamp(col - Math.floor((width - 1) / 2), GRID_SIZE - width),
  ]
}

function Squares({ cells, className, ...props }) {
  return cells.map(([row, col]) => (
    <rect key={`${row}-${col}`} x={col} y={row} width="1" height="1" className={className} {...props} />
  ))
}

function PieceIcon({ cells }) {
  const height = Math.max(...cells.map(([row]) => row)) + 1
  const width = Math.max(...cells.map(([, col]) => col)) + 1
  return (
    <svg viewBox={`${(width - 5.4) / 2} ${(height - 5.4) / 2} 5.4 5.4`} aria-hidden>
      <Squares cells={cells} className="blokus-square" fill={colorOf(HUMAN)} />
    </svg>
  )
}

export default function BlokusGame() {
  const [game, setGame] = useState(createGame)
  const [difficulty, setDifficulty] = useState("hard")
  const [selected, setSelected] = useState(null) // { piece, cells }
  const [pointer, setPointer] = useState(null) // [row, col]
  const [hint, setHint] = useState(null)
  const boardRef = useRef(null)
  const touchRef = useRef(null)

  const canMove = useMemo(() => game.players.map((_, player) => hasLegalMove(game, player)), [game])
  const corners = useMemo(() => openCorners(game, HUMAN), [game])
  const yourTurn = !game.gameOver && game.current === HUMAN && canMove[HUMAN]

  // Plays the computers' turns, and passes for you when you have no legal move.
  useEffect(() => {
    if (game.gameOver || yourTurn) return undefined
    const computer = game.current !== HUMAN
    const delay = canMove[HUMAN] ? COMPUTER_DELAY : FINISHING_DELAY
    const timer = setTimeout(() => {
      const move = computer ? chooseComputerMove(game, game.current, difficulty) : null
      setGame(move ? placeMove(game, move) : passTurn(game))
    }, delay)
    return () => clearTimeout(timer)
  }, [game, yourTurn, canMove, difficulty])

  const origin = selected && pointer ? originFor(selected.cells, pointer) : null
  const preview = origin ? selected.cells.map(([row, col]) => [origin[0] + row, origin[1] + col]) : []
  const previewFits = origin !== null && isValidPlacement(game, HUMAN, selected.cells, ...origin)
  const canPlace = yourTurn && previewFits

  function clearSelection() {
    setSelected(null)
    setPointer(null)
    setHint(null)
  }

  function newGame() {
    setGame(createGame())
    clearSelection()
  }

  function selectPiece(piece) {
    setSelected({ piece, cells: PIECES[piece].cells })
    boardRef.current?.focus({ preventScroll: true })
  }

  function turnPiece(turn) {
    setSelected((current) => current && { ...current, cells: turn(current.cells) })
  }

  function place(cell = pointer) {
    if (!yourTurn || !selected || !cell) return
    const [row, col] = originFor(selected.cells, cell)
    if (!isValidPlacement(game, HUMAN, selected.cells, row, col)) return
    setGame(placeMove(game, { ...selected, row, col }))
    clearSelection()
  }

  function showHint() {
    const move = bestMove(game, HUMAN)
    if (!move) return
    const height = Math.max(...move.cells.map(([row]) => row)) + 1
    const width = Math.max(...move.cells.map(([, col]) => col)) + 1
    setHint(move.cells.map(([row, col]) => [move.row + row, move.col + col]))
    setSelected({ piece: move.piece, cells: move.cells })
    setPointer([move.row + Math.floor((height - 1) / 2), move.col + Math.floor((width - 1) / 2)])
    boardRef.current?.focus({ preventScroll: true })
  }

  function cellAt(event) {
    const box = boardRef.current.getBoundingClientRect()
    return [
      clamp(Math.floor(((event.clientY - box.top) / box.height) * GRID_SIZE), GRID_SIZE - 1),
      clamp(Math.floor(((event.clientX - box.left) / box.width) * GRID_SIZE), GRID_SIZE - 1),
    ]
  }

  // Mouse: hover previews, click places. Touch: tap or drag to position, then tap the piece (or Place).
  function handlePointerDown(event) {
    if (event.pointerType === "mouse" || !selected) return
    const cell = cellAt(event)
    const onPreview = preview.some(([row, col]) => Math.abs(row - cell[0]) <= 1 && Math.abs(col - cell[1]) <= 1)
    touchRef.current = { start: cell, confirm: onPreview }
    event.currentTarget.setPointerCapture(event.pointerId)
    if (!onPreview) setPointer(cell)
  }

  function handlePointerMove(event) {
    if (event.pointerType === "mouse") {
      setPointer(cellAt(event))
      return
    }
    const touch = touchRef.current
    if (!touch) return
    const cell = cellAt(event)
    if (cell[0] !== touch.start[0] || cell[1] !== touch.start[1]) touch.confirm = false
    if (!touch.confirm) setPointer(cell)
  }

  function handlePointerUp(event) {
    if (event.pointerType === "mouse") {
      if (event.button === 0) place(cellAt(event))
      return
    }
    if (touchRef.current?.confirm) place()
    touchRef.current = null
  }

  function handleBoardKey(event) {
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key]
    if (step && selected) {
      event.preventDefault()
      const [row, col] = pointer ?? START_CORNERS[HUMAN]
      setPointer([clamp(row + step[0], GRID_SIZE - 1), clamp(col + step[1], GRID_SIZE - 1)])
    } else if ((event.key === "Enter" || event.key === " ") && selected) {
      event.preventDefault()
      place()
    }
  }

  function handleGameKey(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const key = event.key.toLowerCase()
    if (key === "r") turnPiece(rotate)
    else if (key === "f") turnPiece(flip)
    else if (key === "escape") clearSelection()
  }

  let status
  if (game.gameOver) {
    const winners = winnersOf(game)
    if (winners.length > 1) status = `Game over. Tie between ${winners.map((player) => NAMES[player]).join(" and ")}.`
    else status = winners[0] === HUMAN ? "Game over. You win!" : `Game over. ${NAMES[winners[0]]} wins.`
  } else if (!canMove[HUMAN]) {
    status = "You're out of moves. The computers are finishing up."
  } else if (game.current !== HUMAN) {
    status = `${NAMES[game.current]} is thinking…`
  } else if (!selected) {
    status = "Your turn. Pick a piece."
  } else if (preview.length > 0 && !previewFits) {
    status = "That doesn't fit. Cover a dot without sharing an edge with your own pieces."
  } else {
    status = "Place it so it covers one of the dots."
  }

  return (
    <div className="blokus" onKeyDown={handleGameKey}>
      <div className="blokus-bar">
        <p className="blokus-status" role="status">{status}</p>
        <div className="blokus-actions">
          <div className="blokus-toggle" role="group" aria-label="Computer difficulty">
            {["easy", "hard"].map((level) => (
              <button key={level} type="button" aria-pressed={difficulty === level} onClick={() => setDifficulty(level)}>
                {level === "easy" ? "Easy" : "Hard"}
              </button>
            ))}
          </div>
          <button type="button" className="blokus-button" onClick={newGame}>
            <RotateCcw size={16} aria-hidden /> New game
          </button>
        </div>
      </div>

      <div className="blokus-layout">
        <div className="blokus-board">
          <svg
            ref={boardRef}
            viewBox={`0 0 ${GRID_SIZE} ${GRID_SIZE}`}
            tabIndex={0}
            role="application"
            aria-label="Blokus board, 20 by 20. With a piece selected, use the arrow keys to move it, R to rotate, F to flip, and Enter to place."
            data-active={selected ? "" : undefined}
            onKeyDown={handleBoardKey}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => { touchRef.current = null }}
            onPointerLeave={(event) => { if (event.pointerType === "mouse") setPointer(null) }}
          >
            <path
              className="blokus-grid"
              d={Array.from({ length: GRID_SIZE - 1 }, (_, i) => `M${i + 1} 0V${GRID_SIZE}M0 ${i + 1}H${GRID_SIZE}`).join("")}
            />
            {START_CORNERS.map(([row, col], player) =>
              player !== HUMAN && game.board[row][col] === 0 ? (
                <circle key={player} cx={col + 0.5} cy={row + 0.5} r="0.2" fill={colorOf(player)} />
              ) : null,
            )}
            {game.board.map((line, row) =>
              line.map((owner, col) =>
                owner ? (
                  <rect
                    key={`${row}-${col}`}
                    x={col}
                    y={row}
                    width="1"
                    height="1"
                    className="blokus-square"
                    fill={colorOf(owner - 1)}
                  />
                ) : null,
              ),
            )}
            {yourTurn && corners.map(([row, col]) => (
              <circle key={`${row}-${col}`} cx={col + 0.5} cy={row + 0.5} r="0.2" fill={colorOf(HUMAN)} />
            ))}
            {game.lastMove && game.lastMove.player !== HUMAN && (
              <Squares cells={game.lastMove.cells} className="blokus-last" />
            )}
            {hint && <Squares cells={hint} className="blokus-hint" stroke={colorOf(HUMAN)} />}
            <Squares
              cells={preview}
              className={previewFits ? "blokus-preview" : "blokus-preview blokus-preview--bad"}
              fill={colorOf(HUMAN)}
              stroke={colorOf(HUMAN)}
            />
          </svg>
        </div>

        <div className="blokus-side">
          <ul className="blokus-scores">
            {game.players.map((player, index) => (
              <li key={NAMES[index]} data-current={!game.gameOver && game.current === index ? "" : undefined}>
                <span className="blokus-swatch" style={{ background: colorOf(index) }} />
                <span>{NAMES[index]}</span>
                {!canMove[index] && !game.gameOver && <span className="blokus-out">out</span>}
                <span className="blokus-points">{scoreOf(player)} pts</span>
              </li>
            ))}
          </ul>

          <div className="blokus-tray" role="group" aria-label="Your pieces">
            {PIECES.map(({ name, cells }, piece) => {
              const active = selected?.piece === piece
              return (
                <button
                  key={name}
                  type="button"
                  aria-label={name}
                  aria-pressed={active}
                  disabled={game.players[HUMAN].used[piece] || game.gameOver}
                  onClick={() => selectPiece(piece)}
                >
                  <PieceIcon cells={active ? selected.cells : cells} />
                </button>
              )
            })}
          </div>

          <div className="blokus-controls">
            <button type="button" className="blokus-button" disabled={!selected} onClick={() => turnPiece(rotate)}>
              <RotateCw size={16} aria-hidden /> Rotate <kbd>R</kbd>
            </button>
            <button type="button" className="blokus-button" disabled={!selected} onClick={() => turnPiece(flip)}>
              <FlipHorizontal2 size={16} aria-hidden /> Flip <kbd>F</kbd>
            </button>
            <button type="button" className="blokus-button" disabled={!yourTurn} onClick={showHint}>
              <Lightbulb size={16} aria-hidden /> Hint
            </button>
            <button type="button" className="blokus-button" disabled={!canPlace} onClick={() => place()}>
              <Check size={16} aria-hidden /> Place
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
