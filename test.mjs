import assert from 'node:assert/strict'
import seedrandom from 'seedrandom'
import { createServer } from 'vite'

const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
})
try {
  const { generateValidPuzzle, generateHints, packGrid, unpackGrid } =
    await server.ssrLoadModule('/src/utils/puzzleGenerator.ts')
  const { deduce } = await server.ssrLoadModule('/src/utils/solverUtils.ts')
  const { useGameStore, imageSeed } = await server.ssrLoadModule(
    '/src/stores/gameStore.ts',
  )
  const state = useGameStore.getState
  for (const [rows, columns] of [
    [5, 5],
    [5, 20],
    [15, 10],
    [20, 20],
  ]) {
    for (const density of [0.3, 0.5, 0.7]) {
      for (let i = 0; i < 10; i++) {
        const seed = String(i)
        const grid = generateValidPuzzle(
          { rows, columns },
          density,
          seedrandom(seed),
        )
        assert.deepEqual(
          grid,
          generateValidPuzzle({ rows, columns }, density, seedrandom(seed)),
        )
        assert.deepEqual(grid, unpackGrid(packGrid(grid), columns))
        const result = deduce(generateHints(grid))
        assert.equal(result.moves.length, rows * columns)
        assert.deepEqual(
          grid,
          result.grid.map((row) => row.map((x) => x === 1)),
        )
      }
    }
  }
  const start = (seed) =>
    state().generateNewGame({ rows: 5, columns: 5 }, 'easy', seed)
  assert.throws(() => start('img_bad'))
  assert.throws(() =>
    start('img_' + btoa(JSON.stringify({ s: [1, 999999], g: [1] }))),
  )
  start(
    imageSeed([
      [true, false],
      [false, true],
    ]),
  )
  state().toggleCell(0, 1, true)
  const before = state().game.userGrid
  state().toggleShowSolution()
  assert.equal(state().isVictory, false)
  state().toggleShowSolution()
  assert.deepEqual(before, state().game.userGrid)
  state().toggleCell(1, 0, true)
  assert.equal(state().isVictory, true)
  state().restart()
  state().startAutoSolve()
  state().resetToSetup()
  start('start-again')
  await new Promise((r) => setTimeout(r, 250))
  assert.equal(state().startTime, null)
  console.log(
    '120 puzzle round trips, clue deduction, photo seeds, alternate win, preview and timer reset passed',
  )
} finally {
  await server.close()
}
