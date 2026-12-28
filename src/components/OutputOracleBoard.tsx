import { useEffect, useState } from 'react'
import { Icon } from './Icon'

type OracleRound = { snippet: string; outputs?: number }

type OutputOracleBoardProps = {
  level: { number: number; title: string; rounds?: OracleRound[] }
  values: string[]
  onChange: (next: string[]) => void
  results: Array<{ name: string; passed: boolean; message: string }>
  outcome: 'idle' | 'running' | 'stepping' | 'won' | 'failed'
}

function roundOffsets(rounds: OracleRound[]) {
  const offsets: number[] = []
  let cursor = 0
  for (const item of rounds) {
    offsets.push(cursor)
    cursor += Math.max(1, Number(item.outputs) || 1)
  }
  return offsets
}

function bestStreak(results: Array<{ passed: boolean }>) {
  let best = 0
  let current = 0
  for (const result of results) {
    if (result.passed) {
      current++
      best = Math.max(best, current)
    } else {
      current = 0
    }
  }
  return best
}

export function OutputOracleBoard({ level, values, onChange, results, outcome }: OutputOracleBoardProps) {
  const rounds = level.rounds || []
  const offsets = roundOffsets(rounds)
  const totalLines = rounds.reduce((sum, item) => sum + Math.max(1, Number(item.outputs) || 1), 0)
  const ran = results.length > 0
  const passedRounds = results.filter((result) => result.passed).length
  const streak = bestStreak(results)
  const won = outcome === 'won'

  const [activeRound, setActiveRound] = useState(0)
  useEffect(() => {
    setActiveRound(0)
  }, [level.number])

  function setValue(index: number, value: string) {
    const next = Array.from({ length: totalLines }, (_, i) => values[i] || '')
    next[index] = value
    onChange(next)
  }

  const pillClass = won
    ? 'bg-mint-soft text-on-mint-soft border border-mint'
    : ran || outcome === 'failed'
      ? 'bg-coral-soft text-on-coral-soft border border-coral'
      : 'bg-violet-soft text-on-violet-soft border border-violet'

  const pillText = outcome === 'running'
    ? 'Gazing…'
    : won
      ? `${rounds.length}-round streak!`
      : ran
        ? `${passedRounds} / ${rounds.length} rounds right${streak > 1 ? ` · best streak ${streak}` : ''}`
        : `${rounds.length} rounds to predict`

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-ink">Oracle Chamber</h2>
        <span className={`px-3 py-1 rounded-full font-label text-label-sm tabular-nums ${pillClass}`}>{pillText}</span>
      </div>

      <div className="rounded-xl p-gutter-md border-2 bg-ink border-violet flex flex-col items-center gap-2">
        <div
          className={`w-20 h-20 rounded-full border-4 flex items-center justify-center ${
            won ? 'bg-mint border-mint-deep' : 'bg-violet border-mint'
          }`}
        >
          <span className={`font-code text-headline-md ${won ? 'text-on-mint' : 'text-on-violet'}`}>{won ? 'OK' : '? ? ?'}</span>
        </div>
        <span className="px-4 py-1.5 rounded-full bg-yellow text-on-yellow font-label text-label-md text-center">
          What will the crystal ball print?
        </span>
        {ran && streak > 1 && !won && (
          <span className="font-label text-label-sm text-mint">Best run: {streak} rounds right in a row</span>
        )}
      </div>

      <div className="flex flex-col gap-gutter-sm">
        {rounds.map((item, roundIndex) => {
          const outputCount = Math.max(1, Number(item.outputs) || 1)
          const offset = offsets[roundIndex]
          const check = results[roundIndex]
          const passedRound = Boolean(check?.passed)
          const failedRound = ran && check ? !check.passed : false
          const isActive = activeRound === roundIndex && !won

          return (
            <div
              key={roundIndex}
              className={`rounded-xl border-2 p-gutter-sm flex flex-col gap-gutter-sm transition-colors ${
                passedRound
                  ? 'bg-mint-soft border-mint'
                  : failedRound
                    ? 'bg-coral-soft border-coral'
                    : isActive
                      ? 'bg-light-surface-container-lowest border-violet'
                      : 'bg-cream border-cream-border'
              }`}
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setActiveRound(roundIndex)}
                  className="font-label text-label-md text-ink text-left"
                >
                  Round {roundIndex + 1}
                </button>
                <Icon
                  name={passedRound ? 'check_circle' : failedRound ? 'cancel' : 'help'}
                  filled={passedRound}
                  className={`text-title-md ${passedRound ? 'text-mint-deep' : failedRound ? 'text-coral-deep' : 'text-ink-subtle'}`}
                />
              </div>

              <div className="rounded-lg bg-ink border-2 border-ink overflow-hidden">
                <div className="px-3 py-1.5 border-b border-ink-muted/40 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-coral" />
                  <span className="w-2 h-2 rounded-full bg-yellow" />
                  <span className="w-2 h-2 rounded-full bg-mint" />
                  <span className="ml-1 font-code text-code-sm text-yellow">oracle_{roundIndex + 1}.py</span>
                </div>
                <pre className="m-0 px-3 py-2.5 font-code text-code-sm leading-6 text-on-ink whitespace-pre overflow-x-auto">{item.snippet}</pre>
              </div>

              <div className="flex flex-col gap-2">
                {Array.from({ length: outputCount }).map((_, lineIndex) => {
                  const valueIndex = offset + lineIndex
                  return (
                    <label key={lineIndex} className="flex items-center gap-gutter-sm">
                      <span className="font-label text-label-sm text-ink-muted whitespace-nowrap">
                        {outputCount > 1 ? `Line ${lineIndex + 1}` : 'Output'}
                      </span>
                      <input
                        aria-label={`Round ${roundIndex + 1} output line ${lineIndex + 1}`}
                        value={values[valueIndex] || ''}
                        onChange={(event) => setValue(valueIndex, event.target.value)}
                        onFocus={() => setActiveRound(roundIndex)}
                        placeholder="type what Python prints"
                        spellCheck={false}
                        autoComplete="off"
                        className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-light-surface-container-lowest border-2 border-cream-border text-ink font-code text-code-sm focus:border-violet focus:outline-none"
                      />
                    </label>
                  )
                })}
              </div>

              {failedRound && check?.message && (
                <p className="font-body text-body-sm text-coral-deep">{check.message}</p>
              )}
            </div>
          )
        })}
      </div>

      <p className="font-body text-body-sm text-ink-muted">
        Read each snippet in your head before pressing Check. Consecutive right rounds build a streak; a wrong round resets it.
      </p>
    </div>
  )
}
