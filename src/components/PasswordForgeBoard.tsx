import { Icon } from './Icon'

type ForgeCase = { password: string; expected: boolean; rule?: number }

type PasswordForgeBoardProps = {
  level: { number: number; title: string; rules?: string[]; cases?: ForgeCase[] }
  results: Array<{ name: string; passed: boolean; message: string }>
  outcome: 'idle' | 'running' | 'stepping' | 'won' | 'failed'
  status?: string
  final?: {
    rulesMet?: number
    rulesTotal?: number
    passed?: number
    total?: number
  } | null
}

export function PasswordForgeBoard({ level, results, outcome, final }: PasswordForgeBoardProps) {
  const rules = level.rules || []
  const cases = level.cases || []
  const ran = results.length > 0
  const won = outcome === 'won'

  const validPassed = cases.every((item, index) => {
    const rule = typeof item.rule === 'number' ? item.rule : -1
    return rule < 0 ? Boolean(results[index]?.passed) : true
  })

  const ruleMet = rules.map((_, ruleIndex) => {
    if (!ran || !validPassed) return false
    const badIndices = cases
      .map((item, index) => (item.rule === ruleIndex ? index : -1))
      .filter((index) => index >= 0)
    return badIndices.length > 0 && badIndices.every((index) => Boolean(results[index]?.passed))
  })
  const metCount = ruleMet.filter(Boolean).length
  const passedCases = results.filter((result) => result.passed).length

  const pillClass = won
    ? 'bg-mint-soft text-on-mint-soft border border-mint'
    : ran || outcome === 'failed'
      ? 'bg-coral-soft text-on-coral-soft border border-coral'
      : 'bg-violet-soft text-on-violet-soft border border-violet'

  const pillText = outcome === 'running' || outcome === 'stepping'
    ? 'Checking rules…'
    : `${metCount} / ${rules.length} Rules Met`

  const failed = results.find((result) => !result.passed)

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-ink">Forge Workshop</h2>
        <span className={`px-3 py-1 rounded-full font-label text-label-sm tabular-nums ${pillClass}`}>{pillText}</span>
      </div>

      <div className="rounded-xl p-gutter-md border-2 bg-coral-soft border-coral flex flex-col gap-gutter-sm">
        <div className="flex flex-col gap-2" aria-label="Password rules">
          {rules.map((rule, index) => {
            const met = ruleMet[index]
            const tone = met
              ? 'bg-mint-soft border-mint'
              : ran || outcome === 'failed'
                ? 'bg-light-surface-container-lowest border-coral'
                : 'bg-light-surface-container-lowest border-cream-border'
            return (
              <div
                key={`${rule}-${index}`}
                className={`rounded-lg border-2 p-3 flex items-center gap-3 ${tone}`}
              >
                <Icon
                  name={met ? 'check_circle' : ran || outcome === 'failed' ? 'cancel' : 'radio_button_unchecked'}
                  filled={met}
                  className={`text-title-lg shrink-0 ${met ? 'text-mint-deep' : ran || outcome === 'failed' ? 'text-coral-deep' : 'text-ink-subtle'}`}
                />
                <span className="font-body text-body-md text-ink flex-1">{rule}</span>
                <span className={`font-label text-label-sm ${met ? 'text-mint-deep' : ran || outcome === 'failed' ? 'text-coral-deep' : 'text-ink-muted'}`}>
                  {met ? 'Met' : ran || outcome === 'failed' ? 'Not yet' : 'Untested'}
                </span>
              </div>
            )
          })}
        </div>

        <div className="rounded-lg bg-cream border-2 border-cream-border p-3 flex flex-wrap items-center justify-between gap-2 font-code text-code-sm text-ink">
          <span>
            {ran
              ? `${passedCases} / ${cases.length} test passwords matched the expected answer`
              : 'Return True only when every rule passes — use made-up passwords only.'}
          </span>
          {ran && final?.rulesMet !== undefined && (
            <span className="tabular-nums">{metCount} rule{metCount === 1 ? '' : 's'} verified</span>
          )}
        </div>
      </div>

      {ran && failed && (
        <p className="font-body text-body-sm text-coral-deep">{failed.message}</p>
      )}
      {outcome === 'idle' && (
        <p className="font-body text-body-sm text-ink-muted">
          Write <code className="font-code text-code-sm">is_strong(pw)</code> so it returns True for a strong password and False when any rule fails, then press Run.
        </p>
      )}
    </div>
  )
}
