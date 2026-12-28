import { PY_TIMEOUT_MS, friendlyTimeout } from '../../shared/runner.js'

export type MazeFrame = {
  line: number
  row: number
  col: number
  dir: number
  steps: number
  tiles?: string[]
  gemsLeft?: number
  keys?: number
  mapIndex?: number
  eaten?: number
}

export type GameFinal = {
  row: number
  col: number
  dir: number
  steps: number
  lines: number
  tiles?: string[]
  gemsLeft?: number
  totalGems?: number
  keys?: number
  mapIndex?: number
  mapCount?: number
  mapsSolved?: number
  painted?: number
  matched?: number
  missing?: number
  extra?: number
  eaten?: number
  foodTotal?: number
  built?: number[]
  placedTotal?: number
  gapsDone?: number
  gaps?: number
  targetTotal?: number
  printed?: string
  delivered?: string[]
  deliveredTotal?: number
  parcelsTotal?: number
  batteryUsed?: number
  battery?: number
  rulesMet?: number
  rulesTotal?: number
  passed?: number
  total?: number
}

export type PythonResult = {
  stdout: string
  error: { type: string; message: string; tip: string; traceback?: string } | null
  results: Array<{ name: string; passed: boolean; message: string }>
  game?: {
    won: boolean
    reason: string
    frames: MazeFrame[]
    final: GameFinal
  }
}

const INIT_TIMEOUT_MS = 90000

let worker: Worker | null = null
let seq = 0
let readyResolve: (() => void) | null = null
let readyReject: ((reason: Error) => void) | null = null
let readyPromise: Promise<void> | null = null
const pending = new Map<number, { resolve: (r: PythonResult) => void; timer: ReturnType<typeof setTimeout> }>()

function reset() {
  for (const [, p] of pending) p.resolve(friendlyTimeout() as PythonResult)
  pending.clear()
  readyReject?.(new Error('Python runner was stopped.'))
  readyResolve = null
  readyReject = null
  readyPromise = null
  worker?.terminate()
  worker = null
}

function ensureWorker(): { w: Worker; ready: Promise<void> } {
  if (worker && readyPromise) return { w: worker, ready: readyPromise }
  const w = new Worker(new URL('../workers/python.worker.ts', import.meta.url), { type: 'module' })
  readyPromise = new Promise<void>((resolve, reject) => {
    readyResolve = resolve
    readyReject = reject
  })
  w.onmessage = (event: MessageEvent<{ type?: string; id?: number; result?: PythonResult; error?: string }>) => {
    if (event.data.type === 'ready') {
      readyResolve?.()
      readyResolve = null
      readyReject = null
      return
    }
    if (event.data.type === 'init-error') {
      const err = new Error(event.data.error || 'Could not start Python.')
      readyReject?.(err)
      readyResolve = null
      readyReject = null
      readyPromise = null
      return
    }
    const p = pending.get(event.data.id!)
    if (!p) return
    clearTimeout(p.timer)
    pending.delete(event.data.id!)
    p.resolve(event.data.result || {
      stdout: '',
      error: { type: 'Error', message: event.data.error || 'Python failed to run.', tip: 'Check your code and try again.' },
      results: [],
    })
  }
  w.onerror = () => reset()
  worker = w
  w.postMessage({ type: 'init' })
  return { w, ready: readyPromise }
}

/** Start loading the local Pyodide runtime ahead of the first Run/Check. */
export function warmBrowserPython() {
  void ensureWorker().ready.catch(() => {})
}

export function runInBrowserPython(payload: string): Promise<PythonResult> {
  const { w, ready } = ensureWorker()
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const initTimer = setTimeout(() => {
      reset()
      reject(new Error('Python is taking longer than expected to start.'))
    }, INIT_TIMEOUT_MS)

    ready.then(() => {
      clearTimeout(initTimer)
      const id = ++seq
      timer = setTimeout(() => {
        pending.delete(id)
        reset()
        resolve(friendlyTimeout() as PythonResult)
      }, PY_TIMEOUT_MS)
      pending.set(id, { resolve, timer })
      w.postMessage({ id, payload })
    }).catch((err) => {
      clearTimeout(initTimer)
      reject(err)
    })
  })
}
