import { useState, useEffect, type ReactElement, type ChangeEvent } from 'react'
import { imageSeed, useGameStore } from '../stores/gameStore'
import { type ImageProcessingOptions } from '../types/gameTypes'
import { processImage } from '../utils/imageProcessor'

export const PhotoUploader = (): ReactElement => {
  const [threshold, setThreshold] = useState(128)
  const [maxSize, setMaxSize] = useState({ rows: 15, columns: 15 })

  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imagePreviewUrl, setImagePreviewUrl] = useState('')
  const [previewGrid, setPreviewGrid] = useState<boolean[][] | null>(null)
  const [generatedSeed, setGeneratedSeed] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const generateNewGame = useGameStore((s) => s.generateNewGame)
  useEffect(() => {
    setGeneratedSeed(null)
    setPreviewGrid(null)
    setError(null)
    if (!selectedImage) return
    if (
      ![maxSize.rows, maxSize.columns].every(
        (n) => Number.isInteger(n) && n >= 5 && n <= 20,
      )
    ) {
      setError('Choose whole numbers from 5 to 20.')
      return
    }
    let active = true
    const url = URL.createObjectURL(selectedImage)
    setImagePreviewUrl(url)
    const options: ImageProcessingOptions = { threshold, maxSize }
    const id = setTimeout(async () => {
      try {
        const grid = await processImage(selectedImage, options)
        if (!active) return
        if (!grid.some((row) => row.includes(true)))
          setError(
            'No filled cells. Raise the threshold or choose another photo.',
          )
        else setPreviewGrid(grid)
      } catch {
        if (active) setError('Could not read this image. Try a PNG or JPEG.')
      }
    }, 150)
    return () => {
      active = false
      clearTimeout(id)
      URL.revokeObjectURL(url)
    }
  }, [selectedImage, maxSize, threshold])

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setSelectedImage(file)
    setGeneratedSeed(null)
    setPreviewGrid(null)
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label
          htmlFor="threshold"
          className="block text-sm font-medium text-game-primary"
        >
          Threshold ({threshold})
        </label>
        <input
          id="threshold"
          type="range"
          min="0"
          max="255"
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
          className="w-full"
        />
      </div>

      <div className="space-y-2">
        <span className="block text-sm font-medium text-game-primary">
          Max Size
        </span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="5"
            max="20"
            value={maxSize.rows || ''}
            onChange={(e) =>
              setMaxSize({ ...maxSize, rows: Number(e.target.value) })
            }
            className="w-full px-3 py-2 border rounded"
            placeholder="Rows"
            aria-label="Max rows"
          />
          <input
            type="number"
            min="5"
            max="20"
            value={maxSize.columns || ''}
            onChange={(e) =>
              setMaxSize({ ...maxSize, columns: Number(e.target.value) })
            }
            className="w-full px-3 py-2 border rounded"
            placeholder="Columns"
            aria-label="Max columns"
          />
        </div>
      </div>

      <input
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="block w-full text-sm text-gray-500
                 file:mr-4 file:py-2 file:px-4
                 file:rounded-full file:border-0
                 file:text-sm file:font-semibold
                 file:bg-game-secondary file:text-white
                 hover:file:bg-game-secondary/90"
      />

      {error && <p className="text-sm text-game-accent">{error}</p>}

      {imagePreviewUrl && previewGrid && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="border border-gray-300 rounded p-4">
              <h3 className="text-sm font-medium text-game-primary mb-2">
                Original Image
              </h3>
              <div className="relative" style={{ aspectRatio: '1' }}>
                <img
                  src={imagePreviewUrl}
                  alt="Original"
                  className="absolute inset-0 w-full h-full object-contain"
                />
              </div>
            </div>

            <div className="border border-gray-300 rounded p-4">
              <h3 className="text-sm font-medium text-game-primary mb-2">
                Nonogram Grid
              </h3>
              <div
                className="grid gap-px bg-gray-200"
                style={{
                  gridTemplateColumns: `repeat(${previewGrid[0].length}, 1fr)`,
                  aspectRatio: previewGrid[0].length / previewGrid.length,
                }}
              >
                {previewGrid.map((row, i) =>
                  row.map((cell, j) => (
                    <div
                      key={`${i}-${j}`}
                      className={cell ? 'bg-black' : 'bg-white'}
                    />
                  )),
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            <button
              type="button"
              onClick={() =>
                generateNewGame(maxSize, 'custom', imageSeed(previewGrid))
              }
              className="flex-1 py-3 bg-game-secondary text-white rounded-lg
                       hover:bg-game-secondary/90 transition-colors disabled:opacity-50"
            >
              Create Puzzle
            </button>

            <button
              type="button"
              onClick={() => setGeneratedSeed(imageSeed(previewGrid))}
              className="flex-1 py-3 bg-game-primary text-white rounded-lg
                       hover:bg-game-primary/90 transition-colors"
            >
              Generate Seed
            </button>
          </div>

          {generatedSeed && (
            <div className="mt-4 p-4 bg-gray-100 rounded-lg">
              <p className="text-sm font-medium text-game-primary mb-2">
                Generated Seed:
              </p>
              <code className="block p-2 bg-white rounded border select-all break-all">
                {generatedSeed}
              </code>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
