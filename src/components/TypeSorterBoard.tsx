import { useEffect, useState } from 'react'
import { Icon } from './Icon'

type SorterItem = { text: string; type: string }

type TypeSorterBoardProps = {
  level: { number: number; title: string; items?: SorterItem[] }
  values: string[]
  onChange: (next: string[]) => void
  results: Array<{ name: string; passed: boolean; message: string }>
  outcome: 'idle' | 'running' | 'stepping' | 'won' | 'failed'
}

const BINS = [
  { id: 'int', title: 'int', hint: 'whole numbers', box: 'bg-violet-soft border-violet text-on-violet-soft hover:bg-violet hover:text-on-violet' },
  { id: 'float', title: 'float', hint: 'decimals', box: 'bg-mint-soft border-mint text-on-mint-soft hover:bg-mint hover:text-on-mint' },
  { id: 'str', title: 'str', hint: 'text', box: 'bg-yellow-soft border-yellow text-on-yellow-soft hover:bg-yellow hover:text-on-yellow' },
  { id: 'bool', title: 'bool', hint: 'True / False', box: 'bg-coral-soft border-coral text-on-coral-soft hover:bg-coral hover:text-on-coral' },
]

export function TypeSorterBoard({ level, values, onChange, results, outcome }: TypeSorterBoardProps) {
  const items = level.items || []
  const total = items.length
  const [activeIndex, setActiveIndex] = useState(0)
  useEffect(() => {
    setActiveIndex(0)
  }, [level.number])

  const safeActive = Math.min(Math.max(0, activeIndex), Math.max(0, total - 1))
  const padded = Array.from({ length: total }, (_, index) => values[index] || '')
  const assigned = padded.filter((value) => value.trim().length > 0).length
  const current = items[safeActive]
  const currentBin = padded[safeActive] || ''
  const ran = results.length > 0
  const passed = results.filter((result) => result.passed).length
  const won = outcome === 'won' || (ran && passed === total && total > 0)
  const currentCheck = results[safeActive]
  const currentFailed = ran && currentCheck ? !currentCheck.passed : false

  function assign(bin: string) {
    if (!total) return
    const next = [...padded]
    next[safeActive] = bin
    onChange(next)
    const nextUnassigned = next.findIndex((value) => !value.trim())
    if (nextUnassigned !== -1) setActiveIndex(nextUnassigned)
  }

  const pillClass = won
    ? 'bg-mint-soft text-on-mint-soft border border-mint'
    : ran || outcome === 'failed'
      ? 'bg-coral-soft text-on-coral-soft border border-coral'
      : 'bg-violet-soft text-on-violet-soft border border-violet'

  const pillText = outcome === 'running'
    ? 'Sorting…'
    : won
      ? 'Every value sorted!'
      : ran
        ? `${passed} / ${total} in the right bin`
        : `${assigned} / ${total} sorted`

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-ink">Type Sorting Conveyor</h2>
        <span className={`px-3 py-1 rounded-full font-label text-label-sm tabular-nums ${pillClass}`}>{pillText}</span>
      </div>

      <div className="rounded-xl p-gutter-md border-2 bg-mint-soft border-mint flex flex-col gap-gutter-md">
        {current ? (
          <>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-ink-muted uppercase tracking-wider">
                Falling value {safeActive + 1} of {total}
              </span>
              <Icon name="south" className="text-title-md text-mint-deep motion-safe:animate-bounce" />
            </div>

            <div
              className={`p-4 rounded-xl border-2 text-center bg-light-surface-container-lowest ${
                currentFailed ? 'border-coral' : 'border-violet'
              }`}
            >
              <div className="font-label text-label-sm text-ink-muted">Which bin does this belong in?</div>
              <div className="font-code text-headline-md text-violet-deep break-words mt-1">{current.text}</div>
              {currentBin && (
                <div className="font-body text-body-sm text-ink-muted mt-1">Currently in: {currentBin}</div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5" role="group" aria-label="Type bins">
              {BINS.map((bin) => (
                <button
                  key={bin.id}
                  type="button"
                  aria-pressed={currentBin === bin.id}
                  aria-label={`Put ${current.text} in the ${bin.title} bin`}
                  onClick={() => assign(bin.id)}
                  className={`min-h-[64px] p-3 rounded-lg border-2 border-b-4 font-code text-label-md text-center transition-colors ${bin.box} ${
                    currentBin === bin.id ? 'ring-2 ring-ink' : ''
                  }`}
                >
                  <span className="block text-title-md">{bin.title}</span>
                  <span className="block font-body text-body-sm opacity-80">{bin.hint}</span>
                </button>
              ))}
            </div>

            {currentFailed && currentCheck?.message && (
              <p className="font-body text-body-sm text-coral-deep">{currentCheck.message}</p>
            )}
          </>
        ) : (
          <p className="font-body text-body-md text-ink">This level has no values to sort.</p>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between gap-gutter-sm mb-2">
          <span className="font-label text-label-sm text-ink-muted uppercase tracking-wider">Tap a value to revisit it</span>
          <span className="font-label text-label-sm text-ink-muted tabular-nums">{assigned} / {total} placed</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {items.map((item, index) => {
            const chosen = padded[index]
            const check = results[index]
            const passedItem = Boolean(check?.passed)
            const failedItem = ran && check ? !check.passed : false
            const active = index === safeActive
            return (
              <button
                key={`${item.text}-${index}`}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Value ${index + 1}: ${item.text}, ${chosen ? `currently ${chosen}` : 'not sorted yet'}`}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border-2 font-code text-code-sm max-w-full ${
                  passedItem
                    ? 'bg-mint-soft border-mint text-mint-deep'
                    : failedItem
                      ? 'bg-coral-soft border-coral text-coral-deep'
                      : active
                        ? 'bg-violet-soft border-violet text-violet-deep'
                        : 'bg-cream border-cream-border text-ink'
                }`}
              >
                {ran && check && (
                  <Icon
                    name={passedItem ? 'check_circle' : 'cancel'}
                    filled={passedItem}
                    className="text-label-sm shrink-0"
                  />
                )}
                <span className="truncate max-w-[11rem]">{item.text}</span>
                <span className={`font-body text-body-sm ${chosen ? 'text-ink-muted' : 'text-ink-subtle'}`}>
                  → {chosen || '?'}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <p className="font-body text-body-sm text-ink-muted">
        Pick the bin for the falling value. When every value has a bin, press Check. If a value lands in the wrong bin, tap its chip and try again.
      </p>
    </div>
  )
}
