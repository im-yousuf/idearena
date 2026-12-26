import { useEffect, useState } from 'react'
import { questionTypeLabel } from '../../shared/battle.js'
import { OPTION_SHAPES, OPTION_TONES } from '../lib/battleClient'
import type { QuizQuestion } from '../lib/battleClient'
import { Icon } from './Icon'

export type PreviewQuiz = {
  title: string
  description?: string
  className?: string
  timerSeconds: number
  questions: QuizQuestion[]
}

type Props = {
  quiz: PreviewQuiz
  onClose: () => void
}

/** Teacher-only student preview of a quiz, including correct answers and Yuta's tip. */
export function QuizPreviewModal({ quiz, onClose }: Props) {
  const [index, setIndex] = useState(0)
  const [showAnswer, setShowAnswer] = useState(false)
  const total = quiz.questions.length
  const safeIndex = Math.min(index, Math.max(0, total - 1))
  const question = total ? quiz.questions[safeIndex] : null

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    setShowAnswer(false)
  }, [safeIndex])

  function go(delta: number) {
    setIndex((value) => Math.min(Math.max(0, value + delta), Math.max(0, total - 1)))
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Student preview of ${quiz.title}`}
      className="fixed inset-0 z-50 bg-ink/60 p-gutter-md overflow-y-auto flex items-start sm:items-center justify-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-2xl my-gutter-md rounded-xl bg-cream border-2 border-ink border-b-4 overflow-hidden flex flex-col max-h-[92vh]">
        <div className="bg-light-surface-container-lowest border-b-2 border-cream-border px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm">
          <div className="min-w-0">
            <p className="font-label text-label-sm text-violet-deep uppercase tracking-wider">Student preview</p>
            <h2 className="font-display text-headline-sm text-ink truncate">{quiz.title}</h2>
            <p className="font-body text-body-sm text-ink-muted">
              {total} question{total === 1 ? '' : 's'}
              {quiz.className ? ` · ${quiz.className}` : ''} · {quiz.timerSeconds}s default timer
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="w-10 h-10 rounded-full border-2 border-cream-border bg-cream flex items-center justify-center text-ink hover:border-violet shrink-0"
          >
            <Icon name="close" />
          </button>
        </div>

        {total > 0 && (
          <div className="px-gutter-lg py-gutter-sm bg-cream border-b-2 border-cream-border flex items-center gap-1.5 overflow-x-auto">
            {quiz.questions.map((q, i) => (
              <button
                key={q.id ?? i}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Preview question ${i + 1}`}
                aria-current={i === safeIndex ? 'true' : undefined}
                className={`w-8 h-8 rounded-md border-2 font-label text-label-sm tabular-nums shrink-0 ${
                  i === safeIndex ? 'bg-violet text-on-violet border-violet-deep' : 'bg-light-surface-container-lowest text-ink-muted border-cream-border hover:border-violet'
                }`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
          {!question ? (
            <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg text-center flex flex-col items-center gap-gutter-sm">
              <Icon name="quiz" className="text-display-lg-mobile text-ink-subtle" />
              <h3 className="font-display text-headline-sm text-ink">No questions yet</h3>
              <p className="font-body text-body-md text-ink-muted">Add a question first to preview how it will look for students.</p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="pill bg-violet-soft text-on-violet-soft border-2 border-violet">
                  Question {safeIndex + 1} of {total}
                </span>
                <span className="pill bg-cream text-ink border-2 border-cream-border">
                  <Icon name="category" className="text-label-md text-violet-deep" /> {questionTypeLabel(question.type)}
                </span>
                <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow ml-auto">
                  <Icon name="timer" className="text-label-md text-yellow-deep" />
                  {question.timeLimitSec ?? quiz.timerSeconds}s
                </span>
              </div>

              <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-md flex flex-col gap-gutter-sm">
                <h3 className="font-display text-headline-sm text-ink text-balance">{question.prompt}</h3>
                {question.codeSnippet && (
                  <div className="rounded-lg bg-ink text-on-ink overflow-hidden border-2 border-ink">
                    <div className="px-3 py-1.5 border-b border-ink-muted/40 flex items-center justify-between font-label text-label-sm text-cream-border">
                      <span>question_{safeIndex + 1}.py</span>
                      <span>Python 3.12</span>
                    </div>
                    <pre className="p-gutter-sm font-code text-code-md leading-6 overflow-x-auto whitespace-pre">{question.codeSnippet}</pre>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm" aria-label="Answer choices">
                {question.options.map((option, i) => {
                  const tone = OPTION_TONES[i % OPTION_TONES.length]
                  const isCorrect = i === question.correctIndex
                  const dimmed = showAnswer && !isCorrect
                  return (
                    <div
                      key={i}
                      className={`rounded-lg border-2 border-b-4 p-gutter-sm flex items-start gap-gutter-sm ${tone.solid} ${
                        question.type === 'arrange_code' ? 'sm:col-span-2' : ''
                      } ${dimmed ? 'opacity-40' : ''} ${showAnswer && isCorrect ? 'ring-4 ring-ink ring-offset-2 ring-offset-cream' : ''}`}
                    >
                      <span className="w-7 h-7 rounded-full bg-light-surface-container-lowest text-ink font-display text-label-md flex items-center justify-center shrink-0">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <code className="font-code text-code-md whitespace-pre-wrap flex-1 pt-0.5">{option || '—'}</code>
                      <Icon name={OPTION_SHAPES[i % OPTION_SHAPES.length]} className="text-title-md opacity-80 shrink-0" />
                      {showAnswer && isCorrect && (
                        <Icon name="check_circle" filled className="text-title-md shrink-0" />
                      )}
                    </div>
                  )
                })}
              </div>

              {showAnswer && (
                <div className="rounded-xl bg-light-surface-container-lowest border-2 border-mint border-b-4 p-gutter-md flex flex-col gap-gutter-sm">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="pill bg-mint-soft text-on-mint-soft border-2 border-mint">
                      <Icon name="check_circle" filled className="text-label-md text-mint-deep" /> Correct answer: {String.fromCharCode(65 + question.correctIndex)}
                    </span>
                    <span className="font-code text-code-sm text-ink-muted whitespace-pre-wrap">
                      {question.options[question.correctIndex]}
                    </span>
                  </div>
                  {question.tip && (
                    <div className="rounded-lg bg-cream border-2 border-cream-border p-gutter-sm flex items-start gap-gutter-sm">
                      <Icon name="lightbulb" filled className="text-title-md text-yellow-deep shrink-0" />
                      <p className="font-body text-body-md text-ink">
                        <strong className="font-label">Yuta&apos;s Quick Tip:</strong> {question.tip}
                      </p>
                    </div>
                  )}
                  {question.tip && (
                    <p className="font-body text-body-sm text-ink-muted">
                      Students see the answer and tip only after the question is revealed.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {question && (
          <div className="bg-light-surface-container-lowest border-t-2 border-cream-border px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
            <button
              type="button"
              onClick={() => setShowAnswer((value) => !value)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-light-surface-container-lowest text-ink border-2 border-cream-border border-b-4 font-label text-label-md hover:bg-cream-dim"
            >
              <Icon name={showAnswer ? 'visibility_off' : 'visibility'} className="text-title-md" />
              {showAnswer ? 'Hide answer' : 'Show answer & tip'}
            </button>
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => go(-1)}
                disabled={safeIndex === 0}
                className="px-3 py-2 rounded-md bg-cream text-ink border-2 border-cream-border font-label text-label-md disabled:opacity-40 inline-flex items-center gap-1"
              >
                <Icon name="arrow_back" className="text-title-md" /> Back
              </button>
              {safeIndex < total - 1 ? (
                <button
                  type="button"
                  onClick={() => go(1)}
                  className="px-4 py-2 rounded-md bg-violet text-on-violet border-2 border-violet-deep border-b-4 font-label text-label-md inline-flex items-center gap-1 hover:bg-violet-deep"
                >
                  Next <Icon name="arrow_forward" className="text-title-md" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-md bg-mint text-on-mint border-2 border-mint-deep border-b-4 font-label text-label-md hover:bg-mint-deep"
                >
                  Done
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
