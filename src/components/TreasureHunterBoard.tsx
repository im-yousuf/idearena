import { Icon } from './Icon'

type TreasureMap = {
  name?: string
  rows: string[]
  start: { row: number; col: number; dir: number }
}

type TreasureHunterBoardProps = {
  level: {
    number: number
    title: string
    maps?: TreasureMap[]
  }
  tiles: string[]
  position: { row: number; col: number; dir: number }
  keys: number
  mapIndex: number
  mapsSolved?: number
  status: string
  tone?: 'neutral' | 'won' | 'failed'
}

const ARROW_ROTATION = [0, 90, 180, 270]

function tileLabel(tile: string, isHunter: boolean) {
  if (isHunter) return 'Hunter'
  if (tile === '#') return 'Wall'
  if (tile === 'K') return 'Key'
  if (tile === 'D') return 'Locked door'
  if (tile === 'T') return 'Treasure'
  if (tile === 'S') return 'Start'
  return 'Floor'
}

export function TreasureHunterBoard({
  level,
  tiles,
  position,
  keys,
  mapIndex,
  mapsSolved = 0,
  status,
  tone = 'neutral',
}: TreasureHunterBoardProps) {
  const maps = level.maps || []
  const currentMap = maps[Math.min(mapIndex, Math.max(0, maps.length - 1))]
  const rows = tiles.length ? tiles : currentMap?.rows || []
  const width = rows[0]?.length || currentMap?.rows[0]?.length || 0

  const pillClass =
    tone === 'won'
      ? 'bg-mint-soft text-on-mint-soft border border-mint'
      : tone === 'failed'
        ? 'bg-coral-soft text-on-coral-soft border border-coral'
        : 'bg-violet-soft text-on-violet-soft border border-violet'

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-ink">Dungeon Map</h2>
        <span className={`px-3 py-1 rounded-full font-label text-label-sm tabular-nums ${pillClass}`}>{status}</span>
      </div>

      {maps.length > 0 && (
        <div className="flex flex-wrap items-center gap-gutter-sm" aria-label="Dungeon maps">
          <span className="font-label text-label-sm text-ink-muted uppercase tracking-wider">
            Map {Math.min(mapIndex + 1, maps.length)} of {maps.length}
          </span>
          {maps.map((map, index) => {
            const active = index === Math.min(mapIndex, maps.length - 1)
            const cleared = index < mapsSolved
            return (
              <span
                key={index}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border-2 font-label text-label-sm ${
                  active
                    ? 'bg-violet text-on-violet border-violet-deep'
                    : cleared
                      ? 'bg-mint-soft text-mint-deep border-mint'
                      : 'bg-cream text-ink-muted border-cream-border'
                }`}
              >
                {cleared && <Icon name="check" className="text-label-sm" />}
                {map.name || `Map ${index + 1}`}
              </span>
            )
          })}
        </div>
      )}

      <div className="rounded-xl bg-cream border-2 border-cream-border p-gutter-md">
        <div
          className="grid gap-1.5 w-full max-w-lg mx-auto"
          style={{ gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))` }}
          role="grid"
          aria-label="Treasure dungeon board"
        >
          {rows.map((line, r) =>
            [...line].map((tile, c) => {
              const isHunter = position.row === r && position.col === c
              let cellClass = 'rounded-md aspect-square flex items-center justify-center relative '
              if (tile === '#') {
                cellClass += 'bg-ink'
              } else if (isHunter) {
                cellClass += tone === 'won'
                  ? 'bg-mint-soft border-2 border-mint'
                  : tone === 'failed'
                    ? 'bg-coral-soft border-2 border-coral'
                    : 'bg-violet-soft border-2 border-violet'
              } else if (tile === 'K') {
                cellClass += 'bg-yellow-soft border-2 border-yellow'
              } else if (tile === 'D') {
                cellClass += 'bg-coral-soft border-2 border-coral'
              } else if (tile === 'T') {
                cellClass += 'bg-yellow border-2 border-yellow-deep'
              } else {
                cellClass += 'bg-light-surface-container-lowest border-2 border-cream-border'
              }

              return (
                <div
                  key={`${mapIndex}-${r}-${c}`}
                  className={cellClass}
                  role="gridcell"
                  aria-label={tileLabel(tile, isHunter)}
                >
                  {tile === 'K' && !isHunter && (
                    <Icon name="key" className="text-title-md text-yellow-deep" filled />
                  )}
                  {tile === 'D' && !isHunter && (
                    <Icon name="lock" className="text-title-md text-coral-deep" filled />
                  )}
                  {tile === 'T' && !isHunter && (
                    <Icon name="diamond" className="text-title-md text-ink" filled />
                  )}
                  {isHunter && (
                    <>
                      <img
                        src="/assets/yuta_waving.jpg"
                        alt="Hunter"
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

      <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded-lg bg-cream border-2 border-cream-border p-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-md text-body-sm text-ink-muted">
          <span className="flex items-center gap-1">
            <Icon name="key" className="text-title-md text-yellow-deep" filled /> Key
          </span>
          <span className="flex items-center gap-1">
            <Icon name="lock" className="text-title-md text-coral-deep" filled /> Door
          </span>
          <span className="flex items-center gap-1">
            <Icon name="diamond" className="text-title-md text-ink" filled /> Treasure
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-md">
          <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow">
            <Icon name="key" className="text-title-md text-yellow-deep" filled />
            <span className="tabular-nums">{keys} key{keys === 1 ? '' : 's'}</span>
          </span>
          <span className="font-label text-label-sm text-ink-muted tabular-nums">
            {mapsSolved} / {maps.length} maps cleared
          </span>
        </div>
      </div>
    </div>
  )
}
