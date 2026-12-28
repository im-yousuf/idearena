type Blank = { accepted: string[]; choices?: string[] }

type MissingPieceBoardProps = {
  level: { number: number; template?: string; blanks?: Blank[]; inputMode?: 'choices' | 'type' }
  values: string[]
  onChange: (next: string[]) => void
  tone?: 'neutral' | 'won' | 'failed'
}

export function MissingPieceBoard({ level, values, onChange, tone = 'neutral' }: MissingPieceBoardProps) {
  const blanks = level.blanks || []
  const parts = (level.template || '').split(/(\[\[\d+\]\])/)
  const filled = blanks.filter((_, index) => (values[index] || '').trim().length > 0).length

  const pillClass =
    tone === 'won'
      ? 'bg-mint-soft text-on-mint-soft border border-mint'
      : tone === 'failed'
        ? 'bg-coral-soft text-on-coral-soft border border-coral'
        : 'bg-yellow-soft text-on-yellow-soft border border-yellow'

  function setValue(index: number, value: string) {
    const next = [...values]
    while (next.length < blanks.length) next.push('')
    next[index] = value
    onChange(next)
  }

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-ink">Fill the Missing Pieces</h2>
        <span className={`px-3 py-1 rounded-full font-label text-label-sm tabular-nums ${pillClass}`}>
          {filled} / {blanks.length} filled
        </span>
      </div>

      <p className="font-body text-body-sm text-ink-muted">
        {level.inputMode === 'choices'
          ? 'Choose the right piece for every blank, then press Check.'
          : 'Type the missing piece of code into every blank, then press Check.'}
      </p>

      <div className="rounded-lg bg-ink border-2 border-ink p-gutter-md overflow-x-auto">
        <pre className="m-0 font-code text-code-md leading-8 whitespace-pre-wrap break-words text-on-ink">
          {parts.map((part, index) => {
            const match = /^\[\[(\d+)\]\]$/.exec(part)
            if (!match) return <span key={index}>{part}</span>
            const blankIndex = Number(match[1])
            const blank = blanks[blankIndex] || { accepted: [] }
            const commonClass =
              'mx-1 my-0.5 px-2 py-0.5 rounded-md bg-cream text-ink font-code text-code-sm border-2 border-yellow focus:border-mint focus:outline-none align-baseline'

            if (level.inputMode === 'choices' && blank.choices?.length) {
              return (
                <select
                  key={index}
                  aria-label={`Blank ${blankIndex + 1}`}
                  value={values[blankIndex] || ''}
                  onChange={(event) => setValue(blankIndex, event.target.value)}
                  className={commonClass}
                >
                  <option value="">choose…</option>
                  {blank.choices.map((choice) => (
                    <option key={choice} value={choice}>
                      {choice}
                    </option>
                  ))}
                </select>
              )
            }

            return (
              <input
                key={index}
                aria-label={`Blank ${blankIndex + 1}`}
                value={values[blankIndex] || ''}
                onChange={(event) => setValue(blankIndex, event.target.value)}
                placeholder="type…"
                spellCheck={false}
                autoComplete="off"
                style={{ width: `${Math.max(5, Math.min(18, (values[blankIndex] || blank.accepted?.[0] || '').length + 2))}ch` }}
                className={commonClass}
              />
            )
          })}
        </pre>
      </div>

      <p className="font-body text-body-sm text-ink-muted">
        {level.inputMode === 'choices'
          ? 'Tip: read the whole line around each blank to decide what fits.'
          : 'Tip: spelling, symbols and spacing matter — type exactly what Python needs.'}
      </p>
    </div>
  )
}
