import { Icon } from './Icon'

type GateVisitor = {
  name: string
  age: number
  ticket: boolean
  vip: boolean
  member: boolean
  guard: boolean
  expected: boolean
}

type GatekeeperBoardProps = {
  level: { number: number; title: string; rule?: string; visitors?: GateVisitor[] }
  results: Array<{ name: string; passed: boolean; message: string }>
  outcome: 'idle' | 'running' | 'stepping' | 'won' | 'failed'
  status?: string
}

export function GatekeeperBoard({ level, results, outcome, status }: GatekeeperBoardProps) {
  const visitors = level.visitors || []
  const ran = results.length > 0
  const passedCount = results.filter((result) => result.passed).length
  const sorted = outcome === 'won' || (ran && passedCount === visitors.length && visitors.length > 0)

  const pillClass = sorted
    ? 'bg-mint-soft text-on-mint-soft border border-mint'
    : ran || outcome === 'failed'
      ? 'bg-coral-soft text-on-coral-soft border border-coral'
      : 'bg-violet-soft text-on-violet-soft border border-violet'

  const pillText = outcome === 'running' || outcome === 'stepping'
    ? 'Checking gate…'
    : sorted
      ? 'All visitors sorted!'
      : ran
        ? `${passedCount} / ${visitors.length} sorted`
        : status || `${visitors.length} visitors waiting`

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-ink">Castle Gate</h2>
        <span className={`px-3 py-1 rounded-full font-label text-label-sm tabular-nums ${pillClass}`}>{pillText}</span>
      </div>

      <div className="rounded-xl p-gutter-md border-2 bg-mint-soft border-mint-deep flex flex-col gap-gutter-md">
        <div className="rounded-lg bg-ink text-on-ink p-3 flex items-start justify-between gap-gutter-md">
          <p className="font-label text-label-md text-yellow">
            <span className="text-mint">Castle Gate Rule:</span> {level.rule}
          </p>
          <Icon name="castle" className="text-headline-sm text-mint shrink-0" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" aria-label="Visitors at the gate">
          {visitors.map((visitor, index) => {
            const check = results[index]
            const passedCheck = Boolean(check?.passed)
            const failedCheck = ran && check ? !check.passed : false
            const badges = [
              visitor.ticket ? 'Ticket' : null,
              visitor.vip ? 'VIP' : null,
              visitor.member ? 'Member' : null,
              visitor.guard ? 'Guard' : null,
            ].filter(Boolean) as string[]
            return (
              <div
                key={`${visitor.name}-${index}`}
                className={`p-3 rounded-lg border-2 flex flex-col gap-1.5 ${
                  passedCheck
                    ? 'bg-mint-soft border-mint text-ink'
                    : failedCheck
                      ? 'bg-coral-soft border-coral text-ink'
                      : 'bg-light-surface-container-lowest border-cream-border text-ink'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-label text-label-md text-ink">
                    {visitor.name} <span className="text-ink-muted font-body text-body-sm">({visitor.age})</span>
                  </div>
                  <Icon
                    name={passedCheck ? 'check_circle' : failedCheck ? 'cancel' : 'radio_button_unchecked'}
                    filled={passedCheck}
                    className={`text-title-md shrink-0 ${passedCheck ? 'text-mint-deep' : failedCheck ? 'text-coral-deep' : 'text-ink-subtle'}`}
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {badges.length ? (
                    badges.map((badge) => (
                      <span key={badge} className="px-2 py-0.5 rounded-full bg-cream border border-cream-border font-label text-label-sm text-ink-muted">
                        {badge}
                      </span>
                    ))
                  ) : (
                    <span className="font-body text-body-sm text-ink-muted">No pass, no badge</span>
                  )}
                </div>
                <div className={`font-body text-body-sm ${visitor.expected ? 'text-mint-deep' : 'text-coral-deep'}`}>
                  Goal: {visitor.expected ? 'Allowed' : 'Stopped'}
                </div>
                {failedCheck && check?.message && (
                  <div className="font-body text-body-sm text-coral-deep">{check.message}</div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <p className="font-body text-body-sm text-ink-muted">
        Write <code className="font-code text-code-sm">gate(age, ticket, vip, member, guard)</code> so it returns True for every visitor marked Allowed and False for every visitor marked Stopped, then press Run.
      </p>
    </div>
  )
}
