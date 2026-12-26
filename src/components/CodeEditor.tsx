import { useRef } from 'react'
import type { KeyboardEvent, ReactNode, UIEvent } from 'react'
import { Icon } from './Icon'

type CodeEditorProps = {
  code: string
  onChange: (value: string) => void
  onRun: () => void
  onCheck?: () => void
  filename?: string
  errorLine?: number | null
  activeLine?: number | null
  shortcutHint?: string
  commands?: ReactNode
  disabled?: boolean
}

const KEYWORDS = new Set(['if', 'else', 'elif', 'for', 'in', 'while', 'and', 'or', 'not', 'def', 'return', 'break', 'continue'])
const BUILTINS = new Set(['print', 'input', 'int', 'float', 'str', 'bool', 'range', 'len', 'True', 'False', 'None', 'move', 'turn_left', 'turn_right'])
const TOKEN_RE = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|#[^\n]*|\b[A-Za-z_][A-Za-z0-9_]*\b|\b\d+(?:\.\d+)?\b)/g

function highlightLine(line: string) {
  const parts = line.split(TOKEN_RE)
  return parts.map((part, i) => {
    if (!part) return null
    if (part.startsWith('#')) return <span key={i} className="text-ink-subtle italic">{part}</span>
    if (part.startsWith('"') || part.startsWith("'")) return <span key={i} className="text-yellow">{part}</span>
    if (KEYWORDS.has(part)) return <span key={i} className="text-coral font-semibold">{part}</span>
    if (BUILTINS.has(part)) return <span key={i} className="text-mint">{part}</span>
    if (/^\d/.test(part)) return <span key={i} className="text-yellow-soft">{part}</span>
    return <span key={i} className="text-on-ink">{part}</span>
  })
}

export function CodeEditor({
  code,
  onChange,
  onRun,
  onCheck,
  filename = 'solution.py',
  errorLine = null,
  activeLine = null,
  shortcutHint = 'Ctrl+Enter Run · Ctrl+Shift+Enter Check',
  commands,
  disabled = false,
}: CodeEditorProps) {
  const preRef = useRef<HTMLPreElement>(null)
  const lines = code.split('\n')

  function handleScroll(event: UIEvent<HTMLTextAreaElement>) {
    if (preRef.current) {
      preRef.current.scrollTop = event.currentTarget.scrollTop
      preRef.current.scrollLeft = event.currentTarget.scrollLeft
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'Enter') {
      event.preventDefault()
      ;(onCheck || onRun)()
      return
    }
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      onRun()
      return
    }
    if (event.key === 'Tab') {
      event.preventDefault()
      const el = event.currentTarget
      const start = el.selectionStart
      const end = el.selectionEnd
      const next = code.slice(0, start) + '    ' + code.slice(end)
      onChange(next)
      requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = start + 4 })
    }
  }

  return (
    <div className="rounded-xl bg-ink text-on-ink border-2 border-ink overflow-hidden flex flex-col">
      <div className="px-gutter-lg py-gutter-sm border-b border-ink-muted flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <Icon name="code" className="text-title-md text-yellow" />
          <span className="font-code text-code-sm text-on-ink">{filename}</span>
        </div>
        <div className="flex items-center gap-gutter-md">
          <span className="hidden sm:inline font-label text-label-sm text-ink-subtle">{shortcutHint}</span>
          <span className={`font-label text-label-sm ${errorLine ? 'text-coral' : 'text-mint'}`}>
            {errorLine ? `Error near line ${errorLine}` : activeLine ? `Running line ${activeLine}` : 'Python 3.14'}
          </span>
        </div>
      </div>

      {commands && (
        <div className="px-gutter-lg py-gutter-sm border-b border-ink-muted flex flex-wrap items-center gap-gutter-sm">
          {commands}
        </div>
      )}

      <div className="relative flex font-code text-code-md leading-7">
        <div aria-hidden="true" className="w-12 shrink-0 py-gutter-lg pr-3 flex flex-col text-right text-cream-border select-none tabular-nums bg-ink">
          {lines.map((_, i) => (
            <div key={i} className={`h-7 leading-7 ${errorLine === i + 1 ? 'text-yellow font-semibold' : activeLine === i + 1 ? 'text-mint font-semibold' : ''}`}>{i + 1}</div>
          ))}
        </div>

        <div className="relative flex-1 min-w-0">
          <pre
            ref={preRef}
            aria-hidden="true"
            className="absolute inset-0 m-0 p-gutter-lg overflow-auto whitespace-pre pointer-events-none font-code text-code-md leading-7"
          >
            {lines.map((line, i) => (
              <div
                key={i}
                className={`h-7 leading-7 whitespace-pre ${
                  errorLine === i + 1
                    ? 'bg-coral-deep/70 border-l-4 border-coral -ml-1 pl-1'
                    : activeLine === i + 1
                      ? 'bg-violet-deep/70 border-l-4 border-mint -ml-1 pl-1'
                      : ''
                }`}
              >
                {line ? highlightLine(line) : '\u00A0'}
              </div>
            ))}
          </pre>
          <textarea
            aria-label="Python code editor"
            value={code}
            onChange={(e) => onChange(e.target.value)}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            rows={Math.max(8, lines.length + 1)}
            spellCheck={false}
            disabled={disabled}
            className="relative z-10 w-full bg-transparent text-transparent caret-on-ink p-gutter-lg m-0 border-0 focus:ring-0 focus:outline-none resize-none overflow-auto whitespace-pre font-code text-code-md leading-7 selection:bg-violet/50"
          />
        </div>
      </div>
    </div>
  )
}
