# Infinigrams

Turn a photo into a picture puzzle or generate a random nonogram you can solve from the clues alone.

**[Play Infinigrams](https://stevenegnaczyk.github.io/infinigrams/)** · [Browse the source](https://github.com/StevenEgnaczyk/infinigrams/tree/master) · [Explore the solver](https://github.com/StevenEgnaczyk/infinigrams/blob/master/src/utils/solverUtils.ts)

[![A partially solved nonogram with filled squares and X marks beneath numbered clues](https://raw.githubusercontent.com/StevenEgnaczyk/Portfolio-Homepage/1f93380bc08a34cc9172ca8ae3fc4577cea38e3d/src/assets/Projects/Infinigrams/Infinigrams_1.png)](https://stevenegnaczyk.github.io/infinigrams/)

## Try a puzzle

Choose **Random Puzzle**, paste `ig1:10x15:medium:harbor` into the seed field, and select **Generate Puzzle**. Anyone using that seed gets the same board.

Each clue describes a run of filled squares. For example, a row marked **3 1** needs three adjacent squares, at least one empty square, then a single filled square. In a five-square row, that leaves only one possible arrangement.

## How it works

- **Random boards.** A random pattern can leave the player guessing. The [generator](https://github.com/StevenEgnaczyk/infinigrams/blob/master/src/utils/puzzleGenerator.ts) runs a solver against the clues. If it gets stuck, the generator fills an unresolved row or column and recalculates the clues. Each pass fixes at least one more line.
- **Photo puzzles.** The same adjustment could erase details in a photo. Infinigrams preserves the converted grid and packs it into a shareable seed. The recipient can reconstruct the puzzle without the original image.
- **Alternate solutions.** Two different pictures can satisfy the same clues. The [game store](https://github.com/StevenEgnaczyk/infinigrams/blob/master/src/stores/gameStore.ts) checks the player's row and column clues, so either solution counts.

## Run locally

The default branch serves the published site. Use `master` for the React and TypeScript source.

```sh
git clone --branch master https://github.com/StevenEgnaczyk/infinigrams.git
cd infinigrams
npm install
npm run dev
```

Open the local URL printed by Vite. Run `npm test` for [120 generated puzzle cases and game state checks](https://github.com/StevenEgnaczyk/infinigrams/blob/master/test.mjs), or `npm run build` to type-check and build the site.
