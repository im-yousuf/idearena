import { useState } from 'react'
import { Icon } from './Icon'

type PixelPainterBoardProps = {
  level: {
    number: number
    title: string
    width?: number
    height?: number
    target?: string[] | null
    free?: boolean
    minPixels?: number
  }
  tiles: string[]
  status: string
  tone?: 'neutral' | 'won' | 'failed'
}

const BRUSHES = [
  { name: 'Violet', value: '#6C4CF1' },
  { name: 'Mint', value: '#2ED3A7' },
  { name: 'Sun', value: '#FFC93C' },
  { name: 'Coral', value: '#FF6B6B' },
  { name: 'Ink', value: '#1F1B3A' },
]

function paintedCount(tiles: string[]) {
  let count = 0
  for (const row of tiles) {
    for (const cell of row) {
      if (cell === '#') count++
    }
  }
  return count
}

export function PixelPainterBoard({ level, tiles, status, tone = 'neutral' }: PixelPainterBoardProps) {
  const [brush, setBrush] = useState(BRUSHES[0].value)
  const width = level.width || 6
  const height = level.height || 6
  const rows = Array.from({ length: height }, (_, r) => tiles[r] || '.'.repeat(width))
  const target = level.target || null
  const painted = paintedCount(rows)
  const targetTotal = target ? paintedCount(target) : level.minPixels || 0

  const pillClass =
    tone === 'won'
      ? 'bg-mint-soft text-on-mint-soft border border-mint'
      : tone === 'failed'
        ? 'bg-coral-soft text-on-coral-soft border border-coral'
        : 'bg-violet-soft text-on-violet-soft border border-violet'

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-ink">Pixel Canvas</h2>
        <span className={`px-3 py-1 rounded-full font-label text-label-sm tabular-nums ${pillClass}`}>{status}</span>
      </div>

      <div className="rounded-xl bg-cream border-2 border-cream-border p-gutter-md flex flex-col gap-gutter-sm">
        <div
          className="grid gap-1.5 w-full max-w-[22rem] mx-auto"
          style={{ gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))` }}
          role="grid"
          aria-label="Pixel canvas"
        >
          {rows.map((line, r) =>
            [...line].map((cell, c) => {
              const paintedCell = cell === '#'
              const wanted = target ? target[r]?.[c] === '#' : null
              const missing = wanted === true && !paintedCell
              const extra = wanted === false && paintedCell
              let cellClass = 'rounded-sm aspect-square border-2 flex items-center justify-center '
              if (paintedCell) {
                cellClass += extra
                  ? 'border-coral-deep ring-2 ring-coral'
                  : 'border-ink/20'
              } else if (missing) {
                cellClass += 'bg-yellow-soft border-dashed border-yellow-deep'
              } else {
                cellClass += 'bg-light-surface-container-lowest border-cream-border'
              }

              return (
                <div
                  key={`${r}-${c}`}
                  className={cellClass}
                  role="gridcell"
                  aria-label={
                    paintedCell
                      ? extra
                        ? `Painted pixel at column ${c}, row ${r} — not in the target`
                        : `Painted pixel at column ${c}, row ${r}`
                      : missing
                        ? `Unpainted target pixel at column ${c}, row ${r}`
                        : `Blank pixel at column ${c}, row ${r}`
                  }
                  style={paintedCell && !extra ? { backgroundColor: brush } : undefined}
                >
                  {extra && <Icon name="close" className="text-label-sm text-coral-deep" />}
                  {missing && <span className="w-1.5 h-1.5 rounded-full bg-yellow-deep" aria-hidden="true" />}
                </div>
              )
            })
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm text-ink-muted tabular-nums">
            {target ? `${painted} / ${targetTotal} target pixels painted` : `${painted} / ${targetTotal} pixels painted`}
          </span>
          <div className="flex items-center gap-1.5" role="group" aria-label="Brush color">
            <span className="font-label text-label-sm text-ink-muted">Brush</span>
            {BRUSHES.map((option) => (
              <button
                key={option.value}
                type="button"
                title={option.name}
                aria-label={`${option.name} brush`}
                aria-pressed={brush === option.value}
                onClick={() => setBrush(option.value)}
                className={`w-6 h-6 rounded-full border-2 ${brush === option.value ? 'border-ink ring-2 ring-violet' : 'border-cream-border'}`}
                style={{ backgroundColor: option.value }}
              />
            ))}
          </div>
        </div>
      </div>

      {target ? (
        <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded-lg bg-cream border-2 border-cream-border p-gutter-sm">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-ink-muted uppercase tracking-wider">Target picture</span>
            <p className="font-body text-body-sm text-ink">
              Yellow dots show pixels still missing. Coral marks pixels that do not belong.
            </p>
          </div>
          <div
            className="grid gap-0.5 shrink-0"
            style={{ gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))` }}
            role="img"
            aria-label="Target picture preview"
          >
            {target.map((line, r) =>
              [...line].map((cell, c) => (
                <div
                  key={`t-${r}-${c}`}
                  className={`w-3 h-3 rounded-sm border ${
                    cell === '#' ? 'bg-violet border-violet-deep' : 'bg-light-surface-container-lowest border-cream-border'
                  }`}
                />
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-lg bg-violet-soft border-2 border-violet p-gutter-sm">
          <p className="font-body text-body-sm text-on-violet-soft">
            <strong>Free art!</strong> Use a loop to paint at least {level.minPixels || 8} pixels — a pattern, a picture or anything you like.
          </p>
        </div>
      )}
    </div>
  )
}
