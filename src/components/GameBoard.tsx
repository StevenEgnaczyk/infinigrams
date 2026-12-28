import { useRef, useState } from 'react'
import { useGameStore } from '../stores/gameStore'
import { formatTime } from '../utils/timeUtils'

type Cell = boolean | 'x'
type Drag = { id: number; value: Cell; row: number; col: number }

export const GameBoard = () => {
  const {
    game,
    toggleCell,
    isVictory,
    showSolution,
    isAutoSolving,
    startTime,
    endTime,
    assisted,
    resetToSetup,
    restart,
    currentSeed,
  } = useGameStore()
  const drag = useRef<Drag | null>(null)
  const [tool, setTool] = useState<'Fill' | 'Mark' | 'Erase' | 'Pan'>('Fill')
  if (!game) return null
  const locked = isVictory || showSolution || isAutoSolving || tool === 'Pan'
  const cols = game.columnHints.length
  const finish = () => {
    drag.current = null
  }
  return (
    <main className="flex-1 min-h-0 flex flex-col items-center gap-3 py-3">
      <div className="flex gap-1" aria-label="Drawing tools" role="group">
        {(['Fill', 'Mark', 'Erase', 'Pan'] as const).map((t) => (
          <button
            key={t}
            aria-pressed={tool === t}
            onClick={() => setTool(t)}
            className={
              'px-3 py-2 rounded-lg ' +
              (tool === t ? 'bg-game-secondary text-white' : 'bg-white')
            }
          >
            {t}
          </button>
        ))}
      </div>
      <p className="px-3 text-center text-sm text-slate-700" role="status">
        {showSolution
          ? 'Solution preview · Your moves are saved.'
          : isVictory
            ? assisted
              ? 'Puzzle complete with Auto Solve'
              : 'Solved in ' + formatTime(endTime! - startTime!)
            : isAutoSolving
              ? 'Solving…'
              : 'Match each run of filled squares to a clue. Leave a gap between runs.'}
      </p>
      {isVictory && (
        <div className="flex gap-4">
          <button className="underline" onClick={restart}>
            Replay
          </button>
          <button className="underline" onClick={resetToSetup}>
            New Game
          </button>
        </div>
      )}
      <div className="w-full overflow-auto min-h-0 flex-1">
        <div
          className="grid w-max mx-auto border-2 border-slate-700 select-none"
          style={{
            gridTemplateColumns: 'max-content repeat(' + cols + ', 2rem)',
          }}
          onContextMenu={(e) => e.preventDefault()}
          onPointerUp={finish}
          onPointerCancel={finish}
          onLostPointerCapture={finish}
          onPointerMove={(e) => {
            const d = drag.current
            if (!d || locked || d.id !== e.pointerId) return
            const target = document
              .elementFromPoint(e.clientX, e.clientY)
              ?.closest<HTMLButtonElement>('[data-row]')
            if (!target) return
            const r = Number(target.dataset.row),
              c = Number(target.dataset.col)
            const steps = Math.max(Math.abs(r - d.row), Math.abs(c - d.col))
            for (let i = 1; i <= steps; i++)
              toggleCell(
                Math.round(d.row + ((r - d.row) * i) / steps),
                Math.round(d.col + ((c - d.col) * i) / steps),
                d.value,
              )
            d.row = r
            d.col = c
          }}
        >
          <div className="sticky top-0 left-0 z-20 bg-slate-200" />
          {game.columnHints.map((h, c) => (
            <div
              key={c}
              className="sticky top-0 z-10 bg-slate-200 flex flex-col items-center justify-end font-bold text-sm border-r border-slate-400 py-1"
            >
              {h.map((v, i) => (
                <span key={i}>{v}</span>
              ))}
            </div>
          ))}
          {game.userGrid.map((line, r) => (
            <div key={r} className="contents">
              <div className="sticky left-0 z-10 bg-slate-200 font-bold text-sm px-2 flex items-center border-b border-slate-400 whitespace-pre">
                {game.rowHints[r].join('  ')}
              </div>
              {line.map((val, c) => {
                const cell = showSolution ? game.solution[r][c] : val
                const next: Cell =
                  tool === 'Erase'
                    ? false
                    : tool === 'Mark'
                      ? cell === 'x'
                        ? false
                        : 'x'
                      : cell !== true
                return (
                  <button
                    key={c}
                    data-row={r}
                    data-col={c}
                    aria-label={
                      'Row ' +
                      (r + 1) +
                      ', column ' +
                      (c + 1) +
                      ', ' +
                      (cell === true ? 'filled' : cell ? 'marked' : 'blank')
                    }
                    disabled={locked}
                    className={
                      'h-8 w-8 border-slate-400 text-lg focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 ' +
                      (cell === true
                        ? isVictory
                          ? 'bg-emerald-700 '
                          : 'bg-slate-800 '
                        : 'bg-white ') +
                      (locked ? '' : 'touch-none ') +
                      ((c + 1) % 5 ? 'border-r ' : 'border-r-2 ') +
                      ((r + 1) % 5 ? 'border-b' : 'border-b-2')
                    }
                    onPointerDown={(e) => {
                      if (locked || !e.isPrimary || ![0, 2].includes(e.button))
                        return
                      e.currentTarget.setPointerCapture(e.pointerId)
                      const value =
                        e.button === 2 ? (cell === 'x' ? false : 'x') : next
                      drag.current = { id: e.pointerId, row: r, col: c, value }
                      toggleCell(r, c, value)
                    }}
                    onClick={(e) => {
                      if (e.detail === 0 && !locked) toggleCell(r, c, next)
                    }}
                    onKeyDown={(e) => {
                      const delta: Record<string, number[]> = {
                        ArrowLeft: [0, -1],
                        ArrowRight: [0, 1],
                        ArrowUp: [-1, 0],
                        ArrowDown: [1, 0],
                      }
                      const direction = delta[e.key]
                      if (direction) {
                        e.preventDefault()
                        document
                          .querySelector<HTMLButtonElement>(
                            '[data-row="' +
                              (r + direction[0]) +
                              '"][data-col="' +
                              (c + direction[1]) +
                              '"]',
                          )
                          ?.focus()
                      }
                      if (e.key.toLowerCase() === 'x')
                        toggleCell(r, c, cell === 'x' ? false : 'x')
                    }}
                  >
                    {cell === 'x' ? '×' : ''}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        Puzzle seed
        <input
          aria-label="Puzzle seed"
          readOnly
          value={currentSeed}
          onFocus={(e) => e.target.select()}
          className="rounded px-2 py-1 w-48"
        />
      </label>
    </main>
  )
}
