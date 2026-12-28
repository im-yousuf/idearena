import { Icon } from './Icon'

type DronePad = { name: string; x: number; height?: number; parcels?: string[] }

type DroneDeliveryBoardProps = {
  level: { number: number; title: string; city?: string; battery?: number; pads?: DronePad[] }
  results: Array<{ name: string; passed: boolean; message: string }>
  outcome: 'idle' | 'running' | 'stepping' | 'won' | 'failed'
  status?: string
  final?: {
    delivered?: string[]
    deliveredTotal?: number
    parcelsTotal?: number
    batteryUsed?: number
    battery?: number
  } | null
}

export function DroneDeliveryBoard({ level, results, outcome, final }: DroneDeliveryBoardProps) {
  const pads = level.pads || []
  const totalParcels = pads.reduce((sum, pad) => sum + (pad.parcels?.length || 0), 0)
  const battery = Math.max(0, Number(level.battery ?? final?.battery ?? 0))
  const delivered = Array.isArray(final?.delivered) ? final!.delivered! : []
  const deliveredSet = new Set(delivered)
  const deliveredCount = deliveredSet.size
  const batteryUsed = Math.max(0, Number(final?.batteryUsed || 0))
  const batteryLeft = Math.max(0, battery - batteryUsed)
  const batteryPct = battery > 0 ? Math.round((batteryLeft / battery) * 100) : 0
  const ran = results.length > 0
  const won = outcome === 'won'

  const firstPending = pads.findIndex((pad) => !(pad.parcels || []).every((parcel) => deliveredSet.has(parcel)))

  const pillClass = won
    ? 'bg-mint-soft text-on-mint-soft border border-mint'
    : ran || outcome === 'failed'
      ? 'bg-coral-soft text-on-coral-soft border border-coral'
      : 'bg-violet-soft text-on-violet-soft border border-violet'

  const pillText = outcome === 'running' || outcome === 'stepping'
    ? 'Flying…'
    : `${deliveredCount} / ${totalParcels} Parcels Delivered`

  const failed = results.find((result) => !result.passed)

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-ink">{level.city || 'Twilight City Skyline'}</h2>
        <span className={`px-3 py-1 rounded-full font-label text-label-sm tabular-nums ${pillClass}`}>{pillText}</span>
      </div>

      <div className="rounded-xl p-gutter-md border-2 bg-ink border-violet flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-label text-label-sm text-on-ink/80 uppercase tracking-wider">Battery</span>
          <div className="flex items-center gap-gutter-sm flex-1 max-w-[220px] justify-end gap-2">
            <div className="h-3 flex-1 rounded-full bg-violet-deep border-2 border-violet overflow-hidden">
              <div
                className={`h-full rounded-full ${batteryLeft > 0 ? 'bg-mint' : 'bg-coral'}`}
                style={{ width: `${batteryPct}%` }}
              />
            </div>
            <span className="font-label text-label-sm text-on-ink tabular-nums whitespace-nowrap">
              {batteryLeft} / {battery}
            </span>
            <Icon name="bolt" filled className="text-title-md text-yellow shrink-0" />
          </div>
        </div>

        <div className="flex items-end gap-2 sm:gap-3 pt-2" aria-label="Rooftop pads">
          {pads.map((pad, index) => {
            const parcels = pad.parcels || []
            const padDone = parcels.length > 0 && parcels.every((parcel) => deliveredSet.has(parcel))
            const active = !padDone && index === firstPending && !won
            const status = padDone ? 'Done' : active ? 'Active' : 'Wait'
            const buildingHeight = Math.max(72, Math.round((Number(pad.height) || 120) * 0.95))
            const statusLabel = padDone
              ? 'bg-mint text-on-mint border-mint-deep'
              : active
                ? 'bg-yellow text-on-yellow border-yellow-deep'
                : 'bg-violet-deep text-on-violet border-violet'
            return (
              <div
                key={pad.name}
                className="flex-1 min-w-0 flex flex-col items-center gap-1.5"
                aria-label={`${pad.name} · ${status}`}
              >
                <div className="flex flex-col items-center gap-1 w-full">
                  <span className="font-label text-label-sm text-on-ink truncate max-w-full">{pad.name}</span>
                  <span className={`px-2 py-0.5 rounded-full border font-label text-label-sm ${statusLabel}`}>{status}</span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1 min-h-[22px]">
                  {active && <Icon name="flight" filled className="text-title-md text-yellow" />}
                  {parcels.map((parcel) => {
                    const isDone = deliveredSet.has(parcel)
                    return (
                      <Icon
                        key={parcel}
                        name={isDone ? 'inventory_2' : 'package_2'}
                        filled={!isDone}
                        className={`text-title-md ${isDone ? 'text-ink-subtle' : 'text-yellow'}`}
                      />
                    )
                  })}
                </div>
                <div
                  className="w-full rounded-t-lg bg-violet-deep border-2 border-b-0 border-violet p-1 flex items-start justify-center"
                  style={{ height: `${buildingHeight}px` }}
                  title={`${pad.name}: ${parcels.join(', ')}`}
                >
                  <div className="grid grid-cols-2 gap-1 w-full max-w-[44px] justify-items-center opacity-80">
                    {Array.from({ length: 4 }).map((_, windowIndex) => (
                      <span
                        key={windowIndex}
                        className={`w-2 h-2 rounded-[2px] ${status === 'Done' ? 'bg-mint' : active ? 'bg-yellow' : 'bg-violet'}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="rounded-lg bg-violet-deep border-2 border-violet p-3 flex flex-wrap items-center justify-between gap-2 font-code text-code-sm text-on-ink">
          <span>
            {ran
              ? `${deliveredCount} of ${totalParcels} parcels delivered · battery used ${batteryUsed} / ${battery}`
              : 'Use deliver(rooftop, parcel) and group same-pad parcels to save battery.'}
          </span>
          {ran && (
            <span className="tabular-nums">Battery left: {batteryLeft}</span>
          )}
        </div>
      </div>

      {ran && failed && (
        <p className="font-body text-body-sm text-coral-deep">{failed.message}</p>
      )}
      {outcome === 'idle' && (
        <p className="font-body text-body-sm text-ink-muted">
          Write <code className="font-code text-code-sm">deliver(rooftop, parcel)</code> once, then call it for every parcel. Fly left to right so the battery lasts, then press Run.
        </p>
      )}
    </div>
  )
}
