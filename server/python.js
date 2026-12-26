import { Worker } from 'node:worker_threads'
import { fileURLToPath } from 'node:url'
import { PY_TIMEOUT_MS, friendlyTimeout } from '../shared/runner.js'

const workerPath = fileURLToPath(new URL('./python-worker.js', import.meta.url))
let worker = null
let readyPromise = null
let seq = 0
const pending = new Map()

function resetWorker() {
  for (const [, p] of pending) p.resolve(friendlyTimeout())
  pending.clear()
  if (worker) worker.terminate()
  worker = null
  readyPromise = null
}

function startWorker() {
  if (readyPromise) return readyPromise
  readyPromise = new Promise((resolve, reject) => {
    const w = new Worker(workerPath)
    worker = w
    w.on('message', (msg) => {
      if (msg.ready) return resolve()
      const p = pending.get(msg.id)
      if (!p) return
      clearTimeout(p.timer)
      pending.delete(msg.id)
      p.resolve(msg.error ? { stdout: '', error: { type: 'Error', message: msg.error, tip: 'Check your code and try again.' }, results: [] } : msg.result)
    })
    w.on('error', (err) => {
      reject(err)
      resetWorker()
    })
    w.on('exit', () => resetWorker())
  })
  return readyPromise
}

/** Runs Python in an isolated WASM worker. Always resolves with a result object. */
export async function runPython(payload) {
  try {
    await startWorker()
  } catch {
    return { stdout: '', error: { type: 'Error', message: 'Python runner could not start.', tip: 'Try again in a moment.' }, results: [] }
  }
  const id = ++seq
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(id)
      resetWorker()
      resolve(friendlyTimeout())
    }, PY_TIMEOUT_MS)
    pending.set(id, { resolve, timer })
    worker.postMessage({ id, payload })
  })
}
