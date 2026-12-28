import type { DragEvent } from 'react'
import { Icon } from './Icon'

type JigsawToken = { id: string; text: string; spare: boolean }

type CodeJigsawBoardProps = {
  tokens: JigsawToken[]
  picked: string[]
  onChangePicked: (next: string[]) => void
  tone?: 'neutral' | 'won' | 'failed'
}

export function CodeJigsawBoard({ tokens, picked, onChangePicked, tone = 'neutral' }: CodeJigsawBoardProps) {
  const byId = new Map(tokens.map((token) => [token.id, token]))
  const pickedTokens = picked.map((id) => byId.get(id)).filter((token): token is JigsawToken => Boolean(token))
  const remaining = tokens.filter((token) => !picked.includes(token.id))
  const totalNeeded = tokens.filter((token) => !token.spare).length

  const pillClass =
    tone === 'won'
      ? 'bg-mint-soft text-on-mint-soft border border-mint'
      : tone === 'failed'
        ? 'bg-coral-soft text-on-coral-soft border border-coral'
        : 'bg-violet-soft text-on-violet-soft border border-violet'

  function addLine(id: string) {
    if (!byId.has(id) || picked.includes(id)) return
    onChangePicked([...picked, id])
  }

  function removeLine(id: string) {
    onChangePicked(picked.filter((item) => item !== id))
  }

  function moveLine(id: string, delta: number) {
    const index = picked.indexOf(id)
    const target = index + delta
    if (index < 0 || target < 0 || target >= picked.length) return
    const next = [...picked]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChangePicked(next)
  }

  function insertAt(index: number, id: string) {
    if (!byId.has(id)) return
    const without = picked.filter((item) => item !== id)
    const insertIndex = Math.max(0, Math.min(index, without.length))
    onChangePicked([...without.slice(0, insertIndex), id, ...without.slice(insertIndex)])
  }

  function handleDragStart(event: DragEvent, id: string) {
    event.dataTransfer.setData('text/plain', id)
    event.dataTransfer.effectAllowed = 'move'
  }

  function handleDropPicked(event: DragEvent, index: number) {
    event.preventDefault()
    const id = event.dataTransfer.getData('text/plain')
    if (id) insertAt(index, id)
  }

  function handleDropBank(event: DragEvent) {
    event.preventDefault()
    const id = event.dataTransfer.getData('text/plain')
    if (id) removeLine(id)
  }

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-headline-sm text-ink">Code Jigsaw</h2>
        <span className={`px-3 py-1 rounded-full font-label text-label-sm tabular-nums ${pillClass}`}>
          {pickedTokens.length} / {totalNeeded} lines placed
        </span>
      </div>

      <p className="font-body text-body-sm text-ink-muted">
        Tap or drag shuffled lines into order. Indentation is part of the puzzle — some lines are spares that do not belong.
      </p>

      <div>
        <h3 className="font-label text-label-sm text-ink-muted uppercase tracking-wider mb-2">Your program</h3>
        <ol
          aria-label="Your program lines"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => handleDropPicked(event, picked.length)}
          className="flex flex-col gap-2 min-h-[3.5rem] rounded-lg bg-cream border-2 border-dashed border-cream-border p-2"
        >
          {pickedTokens.length === 0 && (
            <li className="font-body text-body-sm text-ink-muted px-2 py-1">Your lines will appear here in order.</li>
          )}
          {pickedTokens.map((token, index) => (
            <li
              key={token.id}
              draggable
              onDragStart={(event) => handleDragStart(event, token.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.stopPropagation()
                handleDropPicked(event, index)
              }}
              className="flex items-center gap-2 rounded-md bg-light-surface-container-lowest border-2 border-violet p-1 pl-2"
            >
              <span className="w-5 shrink-0 text-right font-code text-code-sm text-ink-muted tabular-nums">{index + 1}</span>
              <pre className="flex-1 min-w-0 overflow-x-auto whitespace-pre font-code text-code-sm text-ink m-0 py-1">{token.text}</pre>
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  aria-label={`Move line ${index + 1} up`}
                  disabled={index === 0}
                  onClick={() => moveLine(token.id, -1)}
                  className="p-1 rounded text-ink-muted hover:text-ink disabled:opacity-30"
                >
                  <Icon name="arrow_upward" className="text-body-md" />
                </button>
                <button
                  type="button"
                  aria-label={`Move line ${index + 1} down`}
                  disabled={index === pickedTokens.length - 1}
                  onClick={() => moveLine(token.id, 1)}
                  className="p-1 rounded text-ink-muted hover:text-ink disabled:opacity-30"
                >
                  <Icon name="arrow_downward" className="text-body-md" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove line ${index + 1}`}
                  onClick={() => removeLine(token.id)}
                  className="p-1 rounded text-coral-deep hover:bg-coral-soft"
                >
                  <Icon name="close" className="text-body-md" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div>
        <h3 className="font-label text-label-sm text-ink-muted uppercase tracking-wider mb-2">
          Shuffled lines {remaining.length > 0 ? `· ${remaining.length} left` : '· all placed'}
        </h3>
        <div
          aria-label="Shuffled line pile"
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDropBank}
          className="flex flex-col gap-2 rounded-lg bg-cream border-2 border-cream-border p-2"
        >
          {remaining.length === 0 && (
            <p className="font-body text-body-sm text-ink-muted px-2 py-1">Pile is empty — check your program, then press Check.</p>
          )}
          {remaining.map((token) => (
            <button
              key={token.id}
              type="button"
              draggable
              onDragStart={(event) => handleDragStart(event, token.id)}
              onClick={() => addLine(token.id)}
              className="text-left rounded-md bg-light-surface-container-lowest border-2 border-cream-border hover:border-violet px-3 py-2 font-code text-code-sm text-ink whitespace-pre overflow-x-auto"
            >
              {token.text}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
