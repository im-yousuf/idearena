import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/Button'
import { CodeEditor } from '../components/CodeEditor'
import { FriendlyErrorCard } from '../components/FriendlyErrorCard'
import { Icon } from '../components/Icon'
import { YutaTutorPanel } from '../components/YutaTutorPanel'
import { runInBrowserPython, warmBrowserPython } from '../lib/python'
import type { PythonResult } from '../lib/python'
import { YUTA_INTRO, yutaReply } from '../lib/yuta'
import type { TutorMessage } from '../lib/yuta'

const STARTER = '# Free practice — write any Python you like!\nname = "Yuta"\nfor i in range(3):\n    print("Hello", name, i + 1)'

export function PlaygroundPage() {
  const [code, setCode] = useState(() => localStorage.getItem('idearena:playground') || STARTER)
  const [stdin, setStdin] = useState('')
  const [result, setResult] = useState<PythonResult | null>(null)
  const [status, setStatus] = useState('Ready')
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState<TutorMessage[]>([YUTA_INTRO])

  useEffect(() => {
    warmBrowserPython()
  }, [])

  function save(value: string) {
    setCode(value)
    localStorage.setItem('idearena:playground', value)
  }

  async function run() {
    if (busy) return
    setBusy(true)
    setStatus('Running…')
    try {
      const payload = JSON.stringify({ code, stdin, tests: [] })
      const res = await runInBrowserPython(payload)
      setResult(res)
      setStatus(res.error ? res.error.type : 'Ran')
    } finally {
      setBusy(false)
    }
  }

  function ask(question: string) {
    setMessages((prev) => [...prev.slice(-20), { from: 'you', text: question }, yutaReply(question, { concept: 'print_sequence', errorType: result?.error?.type })])
  }

  function report(reason: string) {
    void fetch('/api/hints/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lessonNumber: 0, stepIndex: 0, hintLevel: 0, reason }),
    })
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      <section className="lg:col-span-9 flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <span className="pill bg-mint-soft text-on-mint-soft border-2 border-mint"><Icon name="code" filled /> Free Practice</span>
            <h1 className="font-display text-headline-md text-ink mt-2">Playground</h1>
            <p className="font-body text-body-md text-ink-muted">Experiment freely. Your code is saved on this device.</p>
          </div>
          <Link to="/learn"><Button variant="white" icon="arrow_back">Back to Lessons</Button></Link>
        </div>

        <CodeEditor code={code} onChange={save} onRun={run} onCheck={run} filename="playground.py" errorLine={null} disabled={busy} />

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Button variant="mint" icon="play_arrow" onClick={run} disabled={busy}>Run</Button>
          <Button variant="white" icon="restart_alt" onClick={() => { save(STARTER); setResult(null); setStatus('Ready') }}>Reset</Button>
          <span className="font-label text-label-sm text-ink-muted">Ctrl+Enter to run</span>
        </div>

        <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border p-gutter-lg flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-ink">Output</h2>
            <span className="pill bg-cream text-ink-muted border-2 border-cream-border">{status}</span>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-ink-muted">Input box (one value per line)</span>
            <textarea rows={2} value={stdin} onChange={(e) => setStdin(e.target.value)} className="w-full rounded-md bg-cream border-2 border-cream-border p-gutter-sm font-code text-code-sm text-ink" />
          </label>
          <pre className="rounded-lg bg-cream border-2 border-cream-border p-gutter-md font-code text-code-md text-ink min-h-24 whitespace-pre-wrap">
            {result?.error ? '' : result?.stdout || 'Press Run to see your output.'}
          </pre>
          {result?.error && <FriendlyErrorCard error={result.error} />}
        </div>
      </section>

      <div className="lg:col-span-3">
        <YutaTutorPanel
          messages={messages}
          onAsk={ask}
          hintLevel={0}
          hintText={null}
          nextUnlockAfterRuns={null}
          onReport={report}
        />
      </div>
    </main>
  )
}
