import { Icon } from './Icon'

type VariableVaultBoardProps = {
  level: { number: number; title: string; snippet?: string; variables?: string[] }
  values: string[]
  onChange: (next: string[]) => void
  results: Array<{ name: string; passed: boolean; message: string }>
  outcome: 'idle' | 'running' | 'stepping' | 'won' | 'failed'
}

const DIAL_COLORS = [
  { border: 'border-yellow', label: 'text-yellow' },
  { border: 'border-mint', label: 'text-mint' },
  { border: 'border-violet', label: 'text-violet-soft' },
]

export function VariableVaultBoard({ level, values, onChange, results, outcome }: VariableVaultBoardProps) {
  const targets = level.variables || []
  const total = targets.length
  const padded = Array.from({ length: total }, (_, index) => values[index] || '')
  const ran = results.length > 0
  const passed = results.filter((result) => result.passed).length
  const won = outcome === 'won'

  function setValue(index: number, value: string) {
    const next = [...padded]
    next[index] = value
    onChange(next)
  }

  const pillClass = won
    ? 'bg-mint-soft text-on-mint-soft border border-mint'
    : ran || outcome === 'failed'
      ? 'bg-coral-soft text-on-coral-soft border border-coral'
      : 'bg-violet-soft text-on-violet-soft border border-violet'

  const pillText = outcome === 'running'
    ? 'Checking dials…'
    : won
      ? 'Vault open!'
      : ran
        ? `${passed} / ${total} dials correct`
        : `${total} dial${total === 1 ? '' : 's'}`

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-ink">Digital Vault</h2>
        <span className={`px-3 py-1 rounded-full font-label text-label-sm tabular-nums ${pillClass}`}>{pillText}</span>
      </div>

      <div className="rounded-xl bg-ink border-2 border-ink overflow-hidden">
        <div className="px-4 py-2 border-b border-ink-muted/40 flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-coral" />
            <span className="w-2.5 h-2.5 rounded-full bg-yellow" />
            <span className="w-2.5 h-2.5 rounded-full bg-mint" />
            <span className="ml-1 font-code text-code-sm text-yellow">variable_vault.py</span>
          </div>
          <span className="font-code text-code-sm text-mint hidden sm:inline">Python 3.12</span>
        </div>
        <pre className="m-0 px-4 py-3 font-code text-code-sm leading-6 text-on-ink whitespace-pre overflow-x-auto">{level.snippet}</pre>
      </div>

      <div className={`rounded-xl p-gutter-md border-2 bg-ink flex flex-col gap-gutter-md ${won ? 'border-mint' : ran && outcome === 'failed' ? 'border-coral' : 'border-yellow'}`}>
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm text-yellow uppercase tracking-wider">Vault dials · enter final values</span>
          <Icon
            name={won ? 'lock_open' : 'lock'}
            className={`text-headline-sm ${won ? 'text-mint' : 'text-yellow'}`}
            filled={won}
          />
        </div>

        <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))' }}>
          {targets.map((target, index) => {
            const check = results[index]
            const passedDial = Boolean(check?.passed)
            const failedDial = ran && check ? !check.passed : false
            const color = DIAL_COLORS[index % DIAL_COLORS.length]
            return (
              <label
                key={target}
                className={`rounded-xl bg-ink border-2 p-3 flex flex-col gap-1.5 text-center ${
                  passedDial ? 'border-mint' : failedDial ? 'border-coral' : color.border
                }`}
              >
                <span className={`font-code text-code-sm ${color.label}`}>{target}</span>
                <input
                  aria-label={`Final value of ${target}`}
                  value={padded[index] || ''}
                  onChange={(event) => setValue(index, event.target.value)}
                  placeholder="?"
                  spellCheck={false}
                  autoComplete="off"
                  className="w-full px-2 py-1.5 rounded-lg bg-cream border-2 border-cream-border text-ink font-code text-code-md text-center tabular-nums focus:border-violet focus:outline-none"
                />
                <span className="min-h-[18px] font-body text-body-sm">
                  {passedDial ? (
                    <span className="inline-flex items-center gap-1 text-mint">
                      <Icon name="check_circle" filled className="text-label-sm" /> Open
                    </span>
                  ) : failedDial ? (
                    <span className="inline-flex items-center gap-1 text-coral">
                      <Icon name="cancel" filled className="text-label-sm" /> Try again
                    </span>
                  ) : (
                    <span className="text-ink-subtle">locked</span>
                  )}
                </span>
              </label>
            )
          })}
        </div>

        {ran && outcome === 'failed' && (
          <ul className="flex flex-col gap-1" aria-label="Locked dials">
            {results.map((check, index) =>
              !check.passed ? (
                <li key={index} className="font-body text-body-sm text-coral">
                  {check.message || `${targets[index] || 'Dial'} is not right yet.`}
                </li>
              ) : null
            )}
          </ul>
        )}

        {won && (
          <p className="font-body text-body-sm text-mint text-center">
            Every dial matches the trace — the vault swings open!
          </p>
        )}
      </div>

      <p className="font-body text-body-sm text-ink-muted">
        Trace the snippet from top to bottom. Enter each variable's final value (text without quotes is fine), then press Check to open the safe.
      </p>
    </div>
  )
}
