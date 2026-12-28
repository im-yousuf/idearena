import { Icon } from './Icon'

type SnakeBoardProps = {
  level: {
    number: number
    title: string
    rows?: string[]
    foods?: number[][]
  }
  tiles: string[]
  position: { row: number; col: number; dir: number }
  status: string
  tone?: 'neutral' | 'won' | 'failed'
}

const ARROW_ROTATION = [0, 90, 180, 270]

export function SnakeBoard({ level, tiles, position, status, tone = 'neutral' }: SnakeBoardProps) {
  const baseRows = level.rows || []
  const width = baseRows[0]?.length || 0
  const rows = tiles.length ? tiles : baseRows
  const totalFood = level.foods?.length || 0
  const foodLeft = rows.reduce((sum, line) => sum + [...line].filter((cell) => cell === 'F').length, 0)
  const eaten = Math.max(0, totalFood - foodLeft)

  const pillClass =
    tone === 'won'
      ? 'bg-mint-soft text-on-mint-soft border border-mint'
      : tone === 'failed'
        ? 'bg-coral-soft text-on-coral-soft border border-coral'
        : 'bg-violet-soft text-on-violet-soft border border-violet'

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-ink">Snake Garden</h2>
        <span className={`px-3 py-1 rounded-full font-label text-label-sm tabular-nums ${pillClass}`}>{status}</span>
      </div>

      <div className="rounded-xl bg-mint-soft border-2 border-mint-deep p-gutter-md">
        <div
          className="grid gap-1.5 w-full max-w-md mx-auto"
          style={{ gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))` }}
          role="grid"
          aria-label="Snake garden board"
        >
          {rows.map((line, r) =>
            [...line].map((tile, c) => {
              const isHead = position.row === r && position.col === c
              let cellClass = 'rounded-md aspect-square flex items-center justify-center relative '
              if (tile === '#') {
                cellClass += 'bg-ink'
              } else if (isHead) {
                cellClass += tone === 'won'
                  ? 'bg-mint border-2 border-mint-deep'
                  : tone === 'failed'
                    ? 'bg-coral-soft border-2 border-coral'
                    : 'bg-violet-soft border-2 border-violet'
              } else if (tile === 'o') {
                cellClass += 'bg-mint border-2 border-mint-deep'
              } else if (tile === 'F') {
                cellClass += 'bg-coral-soft border-2 border-coral'
              } else {
                cellClass += 'bg-light-surface-container-lowest border-2 border-cream-border'
              }

              return (
                <div
                  key={`${r}-${c}`}
                  className={cellClass}
                  role="gridcell"
                  aria-label={
                    isHead
                      ? 'Snake head'
                      : tile === '#'
                        ? 'Wall'
                        : tile === 'o'
                          ? 'Snake body'
                          : tile === 'F'
                            ? 'Food'
                            : 'Empty tile'
                  }
                >
                  {tile === 'F' && (
                    <Icon name="restaurant" className="text-title-md text-coral-deep" filled />
                  )}
                  {tile === 'o' && !isHead && (
                    <span className="w-1/2 h-1/2 rounded-full bg-mint-deep/70" aria-hidden="true" />
                  )}
                  {isHead && (
                    <>
                      <span className="w-3/4 h-3/4 rounded-full bg-violet flex items-center justify-center text-on-violet">
                        <Icon
                          name="arrow_forward"
                          className="text-title-md"
                          style={{ transform: `rotate(${ARROW_ROTATION[position.dir] ?? 0}deg)` }}
                        />
                      </span>
                    </>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded-lg bg-cream border-2 border-cream-border p-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-md text-body-sm text-ink-muted">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-violet inline-block" aria-hidden="true" /> Snake
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-mint border border-mint-deep inline-block" aria-hidden="true" /> Body
          </span>
          <span className="flex items-center gap-1">
            <Icon name="restaurant" className="text-title-md text-coral-deep" filled /> Food
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-sm bg-ink inline-block" aria-hidden="true" /> Wall
          </span>
        </div>
        <span className="font-label text-label-sm text-ink-muted tabular-nums">
          {eaten} / {totalFood} food eaten · tail grows with every snack
        </span>
      </div>
    </div>
  )
}
