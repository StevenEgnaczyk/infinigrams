import { create } from 'zustand'
import seedrandom from 'seedrandom'
import type { NonogramGame, Difficulty, GridSize } from '../types/gameTypes'
import {
  generateValidPuzzle,
  generateHints,
  packGrid,
  unpackGrid,
} from '../utils/puzzleGenerator'
import { deduce } from '../utils/solverUtils'

type Cell = boolean | 'x'
interface GameState {
  game: NonogramGame | null
  difficulty: Difficulty
  gridSize: GridSize
  showSolution: boolean
  isVictory: boolean
  assisted: boolean
  startTime: number | null
  endTime: number | null
  currentSeed: string
  isAutoSolving: boolean
  solveSpeed: number
  generateNewGame: (
    size: GridSize,
    difficulty: Difficulty,
    seed?: string,
  ) => void
  toggleCell: (row: number, col: number, value: Cell) => void
  toggleShowSolution: () => void
  startAutoSolve: () => void
  setSolveSpeed: (speed: number) => void
  resetToSetup: () => void
  restart: () => void
}

let timer: ReturnType<typeof setTimeout> | undefined
const clean = {
  isAutoSolving: false,
  assisted: false,
  showSolution: false,
  isVictory: false,
  startTime: null,
  endTime: null,
}
const blank = (grid: boolean[][]) => grid.map((row) => row.map(() => false))
const valid = (n: number, min: number) =>
  Number.isInteger(n) && n >= min && n <= 20

export function imageSeed(grid: boolean[][]) {
  return (
    'img_' +
    btoa(
      JSON.stringify({ g: packGrid(grid), s: [grid.length, grid[0].length] }),
    )
  )
}

export const useGameStore = create<GameState>((set, get) => ({
  ...clean,
  game: null,
  difficulty: 'medium',
  gridSize: { rows: 5, columns: 5 },
  currentSeed: '',
  solveSpeed: 3,
  setSolveSpeed: (solveSpeed) => set({ solveSpeed }),
  resetToSetup: () => {
    clearTimeout(timer)
    set({ ...clean, game: null, currentSeed: '' })
  },
  restart: () => {
    clearTimeout(timer)
    const { game } = get()
    if (game)
      set({ ...clean, game: { ...game, userGrid: blank(game.solution) } })
  },
  generateNewGame: (size, difficulty, seed) => {
    let solution: boolean[][]
    if (seed?.startsWith('img_')) {
      if (seed.length > 2048) throw Error('Invalid image seed')
      const {
        g,
        s: [rows, cols],
      } = JSON.parse(atob(seed.slice(4)))
      if (
        !valid(rows, 1) ||
        !valid(cols, 1) ||
        !Array.isArray(g) ||
        g.length !== rows ||
        !g.every((n) => Number.isInteger(n) && n >= 0 && n < 2 ** cols) ||
        !g.some(Boolean)
      )
        throw Error('Invalid image seed')
      solution = unpackGrid(g, cols)
    } else {
      const match = seed?.match(/^ig1:(\d+)x(\d+):(easy|medium|hard):(.+)$/)
      if (match) {
        size = { rows: Number(match[1]), columns: Number(match[2]) }
        difficulty = match[3] as Difficulty
        seed = match[4]
      }
      if (!valid(size.rows, 5) || !valid(size.columns, 5))
        throw Error('Invalid size')
      const key = seed || Math.random().toString(36).slice(2, 10)
      const density =
        difficulty === 'easy' ? 0.7 : difficulty === 'medium' ? 0.5 : 0.3
      solution = generateValidPuzzle(size, density, seedrandom(key))
      seed = ['ig1', size.rows + 'x' + size.columns, difficulty, key].join(':')
      set({ gridSize: size, difficulty })
    }
    clearTimeout(timer)
    set({
      ...clean,
      currentSeed: seed,
      game: { solution, userGrid: blank(solution), ...generateHints(solution) },
    })
  },
  toggleCell: (row, col, value) => {
    const { game, isVictory, showSolution, startTime, isAutoSolving } = get()
    if (!game || isVictory || showSolution || game.userGrid[row][col] === value)
      return
    const userGrid = game.userGrid.slice()
    userGrid[row] = userGrid[row].slice()
    userGrid[row][col] = value
    // Photo puzzles may have multiple valid answers. Judge the actual clues.
    const hints = generateHints(
      userGrid.map((r) => r.map((cell) => cell === true)),
    )
    const won =
      JSON.stringify(hints.rowHints) === JSON.stringify(game.rowHints) &&
      JSON.stringify(hints.columnHints) === JSON.stringify(game.columnHints)
    const now = Date.now()
    set({
      game: { ...game, userGrid },
      startTime: startTime ?? now,
      isVictory: won,
      isAutoSolving: isAutoSolving && !won,
      endTime: won ? now : null,
    })
  },
  toggleShowSolution: () => {
    clearTimeout(timer)
    set((s) => ({ showSolution: !s.showSolution, isAutoSolving: false }))
  },
  startAutoSolve: () => {
    clearTimeout(timer)
    const { game, isAutoSolving, isVictory, showSolution } = get()
    if (!game || isVictory || showSolution) return
    if (isAutoSolving) {
      set({ isAutoSolving: false })
      return
    }
    const { moves, grid } = deduce(game)
    // A photo can require guessing. Finish ambiguous cells from that photo.
    grid.forEach((line, row) =>
      line.forEach((v, col) => {
        if (!v) moves.push({ row, col, value: game.solution[row][col] || 'x' })
      }),
    )
    const queue = moves.filter(
      ({ row, col, value }) =>
        (game.userGrid[row][col] === true) !== (value === true),
    )
    set({ isAutoSolving: true, assisted: true })
    const advance = () => {
      if (!get().isAutoSolving) return
      const move = queue.shift()
      if (!move) {
        set({ isAutoSolving: false })
        return
      }
      timer = setTimeout(() => {
        get().toggleCell(move.row, move.col, move.value)
        advance()
      }, 360 / get().solveSpeed)
    }
    advance()
  },
}))
