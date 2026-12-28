import { Icon } from './Icon'

type BridgeSpan = { length: number; kind?: string }

type BridgeBuilderBoardProps = {
  level: { number: number; title: string; river?: string; spans?: BridgeSpan[]; requireTotal?: boolean }
  results: Array<{ name: string; passed: boolean; message: string }>
  outcome: 'idle' | 'running' | 'stepping' | 'won' | 'failed'
  status?: string
  final?: {
    built?: number[]
    placedTotal?: number
    gapsDone?: number
    gaps?: number
    targetTotal?: number
    printed?: string
  } | null
}

export function BridgeBuilderBoard({ level, results, outcome, final }: BridgeBuilderBoardProps) {
  const spans = level.spans || []
  const targetTotal = spans.reduce((sum, span) => sum + Math.max(0, Number(span.length) || 0), 0)
  const built = Array.isArray(final?.built) ? final!.built : spans.map(() => 0)
  const placed = built.reduce((sum, count) => sum + Math.max(0, Number(count) || 0), 0)
  const totalGaps = spans.length
  const gapsDone = built.filter((count, index) => count > 0 && count >= (spans[index]?.length || 0)).length
  const ran = results.length > 0
  const won = outcome === 'won'
  const hasMaterials = spans.some((span) => (span.kind || 'wood') !== 'wood')

  const pillClass = won
    ? 'bg-mint-soft text-on-mint-soft border border-mint'
    : ran || outcome === 'failed'
      ? 'bg-coral-soft text-on-coral-soft border border-coral'
      : 'bg-violet-soft text-on-violet-soft border border-violet'

  const pillText = outcome === 'running' || outcome === 'stepping'
    ? 'Building bridge…'
    : won
      ? `${totalGaps} Gaps · ${targetTotal} Planks`
      : ran
        ? `${placed} / ${targetTotal} Planks`
        : `${totalGaps} Gaps · ${targetTotal} Planks`

  const failed = results.find((result) => !result.passed)

  const tiles: Array<
    | { type: 'bank'; label: string }
    | { type: 'island'; label: string }
    | { type: 'plank'; gapIndex: number; plankIndex: number; kind: string; built: boolean }
  > = []
  tiles.push({ type: 'bank', label: 'Start' })
  spans.forEach((span, gapIndex) => {
    const length = Math.max(1, Number(span.length) || 0)
    for (let plankIndex = 0; plankIndex < length; plankIndex++) {
      tiles.push({
        type: 'plank',
        gapIndex,
        plankIndex,
        kind: span.kind || 'wood',
        built: (built[gapIndex] || 0) > plankIndex,
      })
    }
    if (gapIndex < spans.length - 1) tiles.push({ type: 'island', label: 'Island' })
  })
  tiles.push({ type: 'bank', label: 'Goal' })

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-ink">{level.river || 'River Gorge'}</h2>
        <span className={`px-3 py-1 rounded-full font-label text-label-sm tabular-nums ${pillClass}`}>{pillText}</span>
      </div>

      <div className="rounded-xl p-gutter-md border-2 bg-mint-soft border-mint-deep flex flex-col gap-gutter-md">
        <div className="grid grid-cols-6 gap-2 items-end" aria-label="Bridge gaps">
          {tiles.map((tile, index) => {
            if (tile.type === 'bank' || tile.type === 'island') {
              const tone = tile.type === 'bank'
                ? 'bg-mint border-mint-deep text-on-mint'
                : 'bg-mint-soft border-mint text-mint-deep'
              return (
                <div
                  key={`${tile.type}-${tile.label}-${index}`}
                  className={`h-20 rounded-lg border-2 flex flex-col items-center justify-center gap-1 font-label text-label-sm ${tone}`}
                >
                  <Icon
                    name={tile.type === 'bank' ? 'flag' : 'park'}
                    filled={tile.type === 'bank'}
                    className="text-title-lg"
                  />
                  <span>{tile.label}</span>
                </div>
              )
            }
            const stone = tile.kind === 'stone'
            return (
              <div
                key={`plank-${tile.gapIndex}-${tile.plankIndex}`}
                title={`Gap ${tile.gapIndex + 1} · ${tile.kind} plank ${tile.plankIndex + 1}`}
                className={`h-14 rounded-lg border-2 flex items-center justify-center font-label text-label-sm ${
                  tile.built
                    ? stone
                      ? 'bg-violet-soft border-violet text-violet-deep'
                      : 'bg-yellow border-yellow-deep text-on-yellow'
                    : 'border-dashed border-cream-border bg-white text-ink-subtle'
                }`}
              >
                {tile.built ? (
                  <span aria-label={`${tile.kind} plank`}>{stone ? 'S' : 'W'}</span>
                ) : (
                  <Icon name="add" className="text-title-md" />
                )}
              </div>
            )
          })}
        </div>

        <div className="rounded-lg bg-cream border-2 border-cream-border p-3 flex flex-wrap items-center justify-between gap-2 font-code text-code-sm text-ink">
          <span>
            {ran
              ? `${placed} of ${targetTotal} planks placed · ${gapsDone}/${totalGaps} gaps complete`
              : `Call place_span(${hasMaterials ? 'length, kind' : 'length'}) for each gap${totalGaps > 1 ? ' — cross_island() moves to the next one' : ''}.`}
          </span>
          {level.requireTotal && (
            <span className={`tabular-nums ${ran && final?.printed?.trim() === String(targetTotal) ? 'text-mint-deep' : 'text-ink-muted'}`}>
              Printed total: {final?.printed ? final.printed.split('\n').slice(-1)[0] : '—'} / {targetTotal}
            </span>
          )}
        </div>
      </div>

      {ran && failed && (
        <p className="font-body text-body-sm text-coral-deep">{failed.message}</p>
      )}
      {outcome === 'idle' && (
        <p className="font-body text-body-sm text-ink-muted">
          Write <code className="font-code text-code-sm">place_span</code> once, then call it for every gap. Use <code className="font-code text-code-sm">cross_island()</code> between gaps, then press Run.
        </p>
      )}
    </div>
  )
}
