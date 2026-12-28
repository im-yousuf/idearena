import { Icon } from './Icon'

type BugHuntBoardProps = {
  level: { number: number; title: string; tests?: Array<{ name: string }> }
  results: Array<{ name: string; passed: boolean; message: string }>
  outcome: 'idle' | 'running' | 'stepping' | 'won' | 'failed'
}

export function BugHuntBoard({ level, results, outcome }: BugHuntBoardProps) {
  const total = level.tests?.length || 0
  const passed = results.filter((result) => result.passed).length
  const ran = results.length > 0

  const state = outcome === 'won' ? 'won' : ran || outcome === 'failed' ? 'failed' : 'neutral'
  const pillClass =
    state === 'won'
      ? 'bg-mint-soft text-on-mint-soft border border-mint'
      : state === 'failed'
        ? 'bg-coral-soft text-on-coral-soft border border-coral'
        : 'bg-violet-soft text-on-violet-soft border border-violet'

  const label =
    outcome === 'won'
      ? 'Repaired!'
      : outcome === 'running' || outcome === 'stepping'
        ? 'Testing…'
        : ran
          ? `${passed} / ${Math.max(total, results.length)} checks passing`
          : `${total} checks to pass`

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-ink">Broken Machine</h2>
        <span className={`px-3 py-1 rounded-full font-label text-label-sm tabular-nums ${pillClass}`}>{label}</span>
      </div>

      <div className="flex items-center gap-gutter-md rounded-lg bg-cream border-2 border-cream-border p-gutter-md">
        <div
          className={`w-16 h-16 shrink-0 rounded-2xl border-2 flex items-center justify-center ${
            state === 'won'
              ? 'bg-mint-soft border-mint text-mint-deep'
              : state === 'failed'
                ? 'bg-coral-soft border-coral text-coral-deep'
                : 'bg-violet-soft border-violet text-violet-deep'
          }`}
        >
          <Icon name={state === 'won' ? 'build_circle' : 'bug_report'} className="text-display-lg-mobile" filled={state === 'won'} />
        </div>
        <div className="flex flex-col gap-1">
          <p className="font-label text-label-md text-ink">
            Level {level.number} · {level.title}
          </p>
          <p className="font-body text-body-sm text-ink-muted">
            {state === 'won'
              ? 'Every test passes — the machine is fixed!'
              : ran
                ? 'Some checks still fail. Read the messages, fix one bug, then run again.'
                : 'The code on the right has bugs. Repair it so every test passes.'}
          </p>
        </div>
      </div>

      {total > 0 && (
        <div>
          <div className="flex items-center justify-between gap-gutter-sm mb-2">
            <span className="font-label text-label-sm text-ink-muted uppercase tracking-wider">Machine checks</span>
            <span className="font-label text-label-sm text-ink-muted tabular-nums">
              {ran ? passed : 0} / {total} passing
            </span>
          </div>
          <div className="flex gap-1.5" role="img" aria-label={ran ? `${passed} of ${total} checks passing` : `${total} checks not run yet`}>
            {Array.from({ length: total }).map((_, index) => {
              const check = results[index]
              const passedCheck = Boolean(check?.passed)
              return (
                <span
                  key={index}
                  title={`Check ${index + 1}: ${passedCheck ? 'passing' : ran ? 'failing' : 'not run yet'}`}
                  className={`h-3 flex-1 rounded-full border ${
                    passedCheck
                      ? 'bg-mint border-mint-deep'
                      : ran && check
                        ? 'bg-coral border-coral-deep'
                        : 'bg-cream-dim border-cream-border'
                  }`}
                />
              )
            })}
          </div>

          <ul className="flex flex-col gap-2 mt-gutter-sm" aria-label="Test checklist">
            {(level.tests || []).map((test, index) => {
              const check = results[index]
              const passedCheck = Boolean(check?.passed)
              return (
                <li
                  key={`${test.name}-${index}`}
                  className={`rounded-lg border-2 p-gutter-sm flex items-start gap-gutter-sm ${
                    passedCheck
                      ? 'bg-mint-soft/50 border-mint'
                      : ran && check
                        ? 'bg-coral-soft/50 border-coral'
                        : 'bg-cream border-cream-border'
                  }`}
                >
                  <Icon
                    name={passedCheck ? 'check_circle' : ran && check ? 'cancel' : 'radio_button_unchecked'}
                    filled={passedCheck}
                    className={`text-title-md shrink-0 ${passedCheck ? 'text-mint-deep' : ran && check ? 'text-coral-deep' : 'text-ink-subtle'}`}
                  />
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-label text-label-md text-ink">{test.name}</span>
                    {ran && check && !passedCheck && check.message && (
                      <span className="font-body text-body-sm text-coral-deep break-words">{check.message}</span>
                    )}
                    {ran && check && passedCheck && (
                      <span className="font-body text-body-sm text-mint-deep">Passing</span>
                    )}
                    {!ran && (
                      <span className="font-body text-body-sm text-ink-muted">Not run yet — press Run to test your fix.</span>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
