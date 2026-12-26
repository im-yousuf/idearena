import { useState } from 'react'
import type { FormEvent } from 'react'
import type { TutorMessage } from '../lib/yuta'
import { Icon } from './Icon'
import { YutaAvatar } from './YutaCard'

type YutaTutorPanelProps = {
  messages: TutorMessage[]
  onAsk: (question: string) => void
  hintLevel: number
  hintText: string | null
  nextUnlockAfterRuns: number | null
  onReport: (reason: string) => void
}

const LEVEL_NAMES = ['Guiding question', 'Concept & line to check', 'Plain steps', 'Worked solution']

export function YutaTutorPanel({ messages, onAsk, hintLevel, hintText, nextUnlockAfterRuns, onReport }: YutaTutorPanelProps) {
  const [question, setQuestion] = useState('')
  const [reporting, setReporting] = useState(false)
  const [reportText, setReportText] = useState('')
  const [reportSent, setReportSent] = useState(false)

  function submitQuestion(event: FormEvent) {
    event.preventDefault()
    const text = question.trim()
    if (!text) return
    onAsk(text)
    setQuestion('')
  }

  function submitReport(event: FormEvent) {
    event.preventDefault()
    onReport(reportText.trim() || 'Hint or explanation was not helpful')
    setReporting(false)
    setReportText('')
    setReportSent(true)
  }

  return (
    <aside aria-label="Yuta tutor chat" className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border p-gutter-lg flex flex-col gap-gutter-md">
      <header className="flex items-center gap-gutter-sm pb-gutter-sm border-b-2 border-cream-border">
        <div className="w-12 h-12 rounded-lg bg-cream border-2 border-violet p-0.5 overflow-hidden shrink-0">
          <YutaAvatar mood="teaching" className="w-full h-full border-0 rounded-sm" />
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <h2 className="font-display text-title-lg text-ink">Yuta</h2>
            <span className="w-2.5 h-2.5 rounded-full bg-mint" aria-label="Online" />
          </div>
          <span className="font-body text-body-sm text-ink-muted">AI Python Study Tutor</span>
        </div>
      </header>

      {hintText && (
        <div className="rounded-lg bg-yellow-soft border-2 border-yellow p-gutter-md flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-yellow-soft flex items-center gap-1">
            <Icon name="lightbulb" className="text-title-md text-yellow-deep" filled />
            Hint {hintLevel} · {LEVEL_NAMES[hintLevel - 1] || 'Hint'}
          </span>
          <p className="font-body text-body-md text-ink whitespace-pre-wrap">{hintText}</p>
        </div>
      )}
      {!hintText && nextUnlockAfterRuns !== null && (
        <div className="rounded-lg bg-cream border-2 border-cream-border p-gutter-sm font-body text-body-sm text-ink-muted">
          Make {nextUnlockAfterRuns} more {nextUnlockAfterRuns === 1 ? 'failed Check run' : 'failed Check runs'} to unlock the next hint.
        </div>
      )}

      <div className="flex flex-col gap-gutter-md max-h-96 overflow-y-auto">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`rounded-lg p-gutter-md flex flex-col gap-1 ${
              msg.from === 'yuta'
                ? 'bg-cream border-2 border-cream-border'
                : 'bg-violet-soft/60 border-2 border-violet-soft self-end'
            }`}
          >
            <span className={`font-label text-label-sm ${msg.from === 'yuta' ? 'text-violet-deep' : 'text-on-violet-soft'}`}>
              {msg.from === 'yuta' ? 'Yuta · AI' : 'You'}
            </span>
            <p className="font-body text-body-md text-ink whitespace-pre-wrap text-pretty">{msg.text}</p>
          </div>
        ))}
      </div>

      <form onSubmit={submitQuestion} className="pt-gutter-sm border-t-2 border-cream-border flex items-center gap-gutter-sm">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          type="text"
          aria-label="Ask Yuta a question about Python"
          placeholder="Ask Yuta about Python…"
          className="flex-1 min-w-0 px-3.5 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink placeholder:text-ink-muted font-body text-body-sm focus:border-violet focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Send question to Yuta"
          className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-violet text-on-violet border-2 border-violet-deep border-b-4 hover:bg-violet-deep active:translate-y-0.5 active:border-b-2 transition-transform duration-state-change shrink-0"
        >
          <Icon name="send" className="text-title-md" filled />
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-t-2 border-cream-border pt-gutter-sm">
        <span className="font-body text-body-sm text-ink-subtle">Yuta is an AI and only coaches.</span>
        {!reporting && !reportSent && (
          <button type="button" onClick={() => setReporting(true)} className="font-label text-label-sm text-coral-deep hover:underline inline-flex items-center gap-1">
            <Icon name="flag" className="text-body-md" /> Report
          </button>
        )}
        {reportSent && <span className="font-body text-body-sm text-mint-deep">Report sent — thank you.</span>}
      </div>

      {reporting && (
        <form onSubmit={submitReport} className="rounded-lg bg-coral-soft border-2 border-coral p-gutter-sm flex flex-col gap-gutter-sm">
          <label className="font-label text-label-sm text-on-coral-soft">Report this hint or answer</label>
          <textarea
            rows={2}
            value={reportText}
            onChange={(e) => setReportText(e.target.value)}
            placeholder="What was unclear or off-topic?"
            className="w-full p-2 rounded-sm bg-light-surface-container-lowest border-2 border-coral text-ink font-body text-body-sm"
          />
          <div className="flex gap-gutter-sm">
            <button type="submit" className="px-3 py-1.5 rounded-sm bg-coral text-on-coral border-2 border-coral-deep font-label text-label-sm">Send report</button>
            <button type="button" onClick={() => setReporting(false)} className="font-label text-label-sm text-ink-muted hover:text-ink">Cancel</button>
          </div>
        </form>
      )}
    </aside>
  )
}
