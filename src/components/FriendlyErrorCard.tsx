import { Icon } from './Icon'
import { YutaAvatar } from './YutaCard'

export type FriendlyError = {
  type: string
  message: string
  tip: string
  traceback?: string
}

export function FriendlyErrorCard({ error }: { error: FriendlyError }) {
  return (
    <article aria-label="Friendly error explanation" className="rounded-xl bg-light-surface-container-lowest border-2 border-coral border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <YutaAvatar mood="curious" className="w-14 h-14 shrink-0 border-coral" />
          <div className="flex flex-col gap-1">
            <span className="inline-flex items-center gap-1.5 self-start px-2.5 py-0.5 rounded-full bg-coral-soft text-on-coral-soft">
              <Icon name="bug_report" className="text-body-md text-on-coral-soft" filled />
              <span className="font-label text-label-sm">{error.type}</span>
            </span>
            <h2 className="font-display text-headline-sm text-ink">Let's untangle this together</h2>
          </div>
        </div>
      </header>

      <p className="font-body text-body-md text-ink-muted text-pretty">
        <strong className="text-ink">{error.tip}</strong>
      </p>

      <div className="rounded-lg bg-coral-soft border-2 border-coral p-gutter-sm flex flex-col gap-1">
        <span className="font-label text-label-sm text-on-coral-soft">Original Python error</span>
        <pre className="font-code text-code-sm text-on-coral-soft whitespace-pre-wrap break-words">{error.type}: {error.message}</pre>
        {error.traceback && (
          <details className="mt-1">
            <summary className="font-label text-label-sm text-coral-deep cursor-pointer">Show full traceback</summary>
            <pre className="mt-1 font-code text-code-sm text-on-coral-soft whitespace-pre-wrap break-words">{error.traceback.trim()}</pre>
          </details>
        )}
      </div>
    </article>
  )
}
