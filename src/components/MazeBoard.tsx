import { Icon } from './Icon'

type MazeBoardProps = {
  rows: string[]
  start: { row: number; col: number; dir: number }
  position: { row: number; col: number; dir: number }
  visited: string[]
  status: string
  tone?: 'neutral' | 'won' | 'failed'
}

const ARROW_ROTATION = [0, 90, 180, 270]

export function MazeBoard({ rows, start, position, visited, status, tone = 'neutral' }: MazeBoardProps) {
  const visitedSet = new Set(visited)
  const pillClass =
    tone === 'won'
      ? 'bg-mint-soft text-on-mint-soft border border-mint'
      : tone === 'failed'
        ? 'bg-coral-soft text-on-coral-soft border border-coral'
        : 'bg-violet-soft text-on-violet-soft border border-violet'

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-ink">Maze Grid</h2>
        <span className={`px-3 py-1 rounded-full font-label text-label-sm tabular-nums ${pillClass}`}>{status}</span>
      </div>

      <div className="rounded-xl bg-cream border-2 border-cream-border p-gutter-md">
        <div className="grid grid-cols-6 gap-2 max-w-md mx-auto" role="grid" aria-label="Robot maze board">
          {rows.map((line, r) =>
            [...line].map((tile, c) => {
              const key = `${r}-${c}`
              const isYuta = position.row === r && position.col === c
              const wasVisited = visitedSet.has(key)
              const gemCollected = tile === 'G' && wasVisited
              let cellClass = 'rounded-md aspect-square flex items-center justify-center relative '
              if (tile === '#') {
                cellClass += 'bg-ink'
              } else if (isYuta) {
                cellClass += tone === 'won' ? 'bg-mint-soft border-2 border-mint' : tone === 'failed' ? 'bg-coral-soft border-2 border-coral' : 'bg-violet-soft border-2 border-violet'
              } else if (tile === 'F') {
                cellClass += 'bg-mint-soft border-2 border-mint'
              } else if (tile === 'G') {
                cellClass += gemCollected ? 'bg-mint-soft border-2 border-mint' : 'bg-yellow-soft border-2 border-yellow'
              } else if (wasVisited) {
                cellClass += 'bg-mint-soft border-2 border-mint'
              } else {
                cellClass += 'bg-light-surface-container-lowest border-2 border-cream-border'
              }

              return (
                <div key={key} className={cellClass} role="gridcell" aria-label={cellLabel(tile, isYuta, wasVisited)}>
                  {tile === 'G' && !gemCollected && !isYuta && (
                    <Icon name="diamond" className="text-headline-sm text-yellow-deep" filled />
                  )}
                  {tile === 'F' && !isYuta && (
                    <Icon name="flag" className="text-headline-sm text-mint-deep" filled />
                  )}
                  {tile === 'S' && !isYuta && (
                    <span className="font-label text-label-sm text-ink-subtle">S</span>
                  )}
                  {isYuta && (
                    <>
                      <img
                        src="/assets/yuta_waving.jpg"
                        alt="Yuta"
                        className="w-4/5 h-4/5 rounded-sm object-cover border border-violet-deep"
                      />
                      <span
                        className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-violet text-on-violet border border-ink flex items-center justify-center"
                        aria-hidden="true"
                      >
                        <Icon
                          name="arrow_forward"
                          className="text-label-sm"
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

      <div className="flex flex-wrap items-center justify-between gap-gutter-sm text-body-sm text-ink-muted">
        <span className="flex items-center gap-1">
          <Icon name="diamond" className="text-title-md text-yellow-deep" filled /> Gem
        </span>
        <span className="flex items-center gap-1">
          <Icon name="flag" className="text-title-md text-mint-deep" filled /> Flag
        </span>
        <span className="flex items-center gap-1">
          <img src="/assets/yuta_waving.jpg" alt="" className="w-5 h-5 rounded-sm object-cover border border-violet" /> Yuta starts at ({start.row}, {start.col}) facing East
        </span>
      </div>
    </div>
  )
}

function cellLabel(tile: string, isYuta: boolean, visited: boolean) {
  if (isYuta) return 'Yuta'
  if (tile === '#') return 'Wall'
  if (tile === 'G') return visited ? 'Collected gem' : 'Gem'
  if (tile === 'F') return 'Flag'
  if (tile === 'S') return 'Start'
  return visited ? 'Visited floor' : 'Floor'
}
