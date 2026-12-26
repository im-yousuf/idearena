import { Icon } from './Icon'

type FarmBoardProps = {
  tiles: string[]
  targets: string[]
  position: { row: number; col: number; dir: number }
  status: string
  tone?: 'neutral' | 'won' | 'failed'
}

const ARROW_ROTATION = [0, 90, 180, 270]
const TILE_LABEL: Record<string, string> = {
  '.': 'Bare soil',
  s: 'Dry seed',
  w: 'Watered crop',
  h: 'Harvested crop',
  '#': 'Fence',
  S: 'Start soil',
}
const TILE_ICON: Record<string, string> = { s: 'eco', w: 'water_drop', h: 'agriculture' }

function tileStyle(tile: string) {
  if (tile === '#') return 'bg-ink'
  if (tile === 's') return 'bg-yellow-soft border-2 border-mint-deep'
  if (tile === 'w') return 'bg-violet-soft border-2 border-violet'
  if (tile === 'h') return 'bg-mint border-2 border-mint-deep'
  return 'bg-cream border border-mint'
}

function mismatchCount(tiles: string[], targets: string[]) {
  let n = 0
  tiles.forEach((line, r) => [...line].forEach((tile, c) => {
    const wanted = targets[r]?.[c] || '.'
    if (tile !== wanted && !(tile === 'S' && wanted === '.')) n++
  }))
  return n
}

export function FarmBoard({ tiles, targets, position, status, tone = 'neutral' }: FarmBoardProps) {
  const pillClass =
    tone === 'won'
      ? 'bg-mint-soft text-on-mint-soft border border-mint'
      : tone === 'failed'
        ? 'bg-coral-soft text-on-coral-soft border border-coral'
        : 'bg-violet-soft text-on-violet-soft border border-violet'

  const mismatches = mismatchCount(tiles, targets)

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-ink">Sunny Crop Field</h2>
        <span className={`px-3 py-1 rounded-full font-label text-label-sm tabular-nums ${pillClass}`}>{status}</span>
      </div>

      <div className="rounded-xl p-gutter-md border-2 bg-mint-soft border-mint-deep">
        <div className="grid grid-cols-6 gap-2 max-w-sm mx-auto" role="grid" aria-label="Farm field board">
          {tiles.map((line, r) =>
            [...line].map((tile, c) => {
              const wanted = targets[r]?.[c] || '.'
              const targetTile = wanted === 'S' ? '.' : wanted
              const isYuta = position.row === r && position.col === c
              const mismatch = tile !== targetTile && !(tile === 'S' && targetTile === '.')
              let cellClass = 'rounded-md aspect-square flex items-center justify-center relative ' + tileStyle(tile)
              if (isYuta) cellClass += ' ring-2 ring-violet-deep'
              else if (mismatch) cellClass += ' ring-2 ring-coral'

              return (
                <div key={`${r}-${c}`} className={cellClass} role="gridcell" aria-label={cellLabel(tile, targetTile, isYuta, mismatch)}>
                  {TILE_ICON[tile] && !isYuta && (
                    <Icon name={TILE_ICON[tile]} className="text-headline-sm" filled />
                  )}
                  {tile === 'S' && !isYuta && <span className="font-label text-label-sm text-ink-subtle">S</span>}
                  {isYuta && (
                    <>
                      <img src="/assets/yuta_waving.jpg" alt="Yuta" className="w-4/5 h-4/5 rounded-sm object-cover border border-violet-deep" />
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

      <div className="flex flex-wrap items-center gap-gutter-md text-body-sm text-ink-muted">
        <span className="flex items-center gap-1"><Icon name="eco" className="text-title-md text-mint-deep" filled /> Dry seed (s)</span>
        <span className="flex items-center gap-1"><Icon name="water_drop" className="text-title-md text-violet-deep" filled /> Watered (w)</span>
        <span className="flex items-center gap-1"><Icon name="agriculture" className="text-title-md text-mint-deep" filled /> Harvested (h)</span>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-gutter-md rounded-lg bg-cream border-2 border-cream-border p-gutter-sm">
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-ink-muted uppercase tracking-wider">Target field</span>
          <p className="font-body text-body-sm text-ink">
            <strong className={mismatches ? 'text-coral-deep' : 'text-mint-deep'}>
              {mismatches ? `${mismatches} tile${mismatches === 1 ? '' : 's'} still to fix` : 'Field matches target!'}
            </strong>
          </p>
          <p className="font-body text-body-sm text-ink-muted">plant() on soil · water() if dry · harvest() when watered</p>
        </div>
        <div className="grid grid-cols-6 gap-0.5 shrink-0" role="img" aria-label="Target field preview">
          {targets.map((line, r) =>
            [...line].map((tile, c) => {
              const normalized = tile === 'S' ? '.' : tile
              return (
                <div
                  key={`t-${r}-${c}`}
                  title={TILE_LABEL[tile] || tile}
                  className={`w-4 h-4 rounded-sm border ${tileStyle(normalized)}`}
                />
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}

function cellLabel(tile: string, wanted: string, isYuta: boolean, mismatch: boolean) {
  if (isYuta) return 'Yuta'
  const name = TILE_LABEL[tile] || tile
  return mismatch ? `${name}, target ${TILE_LABEL[wanted] || wanted}` : name
}
