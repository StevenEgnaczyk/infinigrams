import type { NonogramGame } from '../types/gameTypes'

// Intersect all legal placements of the ordered runs, including their separators.
// Boards are capped at 20 columns/rows, so one bit per cell fits in a JS integer.
export function possibilities(length: number, runs: number[]): number[] {
  if (!runs[0]) return [0]
  const masks: number[] = []
  function visit(index: number, start: number, mask: number) {
    if (index === runs.length) {
      masks.push(mask)
      return
    }
    const size = runs[index]
    const remaining = runs.slice(index + 1).reduce((n, r) => n + r + 1, 0)
    for (let at = start; at + size + remaining <= length; at++) {
      visit(index + 1, at + size + 1, mask | (((1 << size) - 1) << at))
    }
  }
  visit(0, 0, 0)
  return masks
}

type Hints = Pick<NonogramGame, 'rowHints' | 'columnHints'>
export function deduce({ rowHints, columnHints }: Hints) {
  const grid = rowHints.map(() => columnHints.map(() => 0))
  const lines = [...rowHints, ...columnHints].map((runs, index) => {
    const horizontal = index < rowHints.length
    const cells = (horizontal ? columnHints : rowHints).map((_, i) =>
      horizontal ? [index, i] : [i, index - rowHints.length],
    )
    return { cells, masks: possibilities(cells.length, runs) }
  })
  const moves: { row: number; col: number; value: true | 'x' }[] = []
  let changed = true
  while (changed) {
    changed = false
    for (const line of lines) {
      let full = 0,
        empty = 0
      line.cells.forEach(([r, c], i) => {
        if (grid[r][c] === 1) full |= 1 << i
        if (grid[r][c] === -1) empty |= 1 << i
      })
      line.masks = line.masks.filter((m) => (m & full) === full && !(m & empty))
      if (!line.masks.length) throw Error('Inconsistent puzzle')
      const always = line.masks.reduce((a, b) => a & b)
      const sometimes = line.masks.reduce((a, b) => a | b)
      line.cells.forEach(([row, col], i) => {
        const bit = 1 << i
        if (grid[row][col] || (sometimes & bit && !(always & bit))) return
        grid[row][col] = always & bit ? 1 : -1
        moves.push({ row, col, value: always & bit ? true : 'x' })
        changed = true
      })
    }
  }
  return { grid, moves }
}
