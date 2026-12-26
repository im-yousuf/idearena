import { HARNESS_PY } from '../../shared/runner.js'

interface PyodideInstance {
  runPython: (code: string) => unknown
  globals: { get: (name: string) => (payload: string) => string }
}

let pyodide: PyodideInstance | null = null
let initPromise: Promise<PyodideInstance> | null = null

async function ensurePyodide(): Promise<PyodideInstance> {
  if (pyodide) return pyodide
  if (!initPromise) {
    initPromise = (async () => {
      // Use origin-absolute URLs and an indirect import so Vite's dev server
      // doesn't append `?import` (which it rejects for public .mjs files).
      const indexURL = new URL('/pyodide/', self.location.origin).href
      const importModule = new Function('u', 'return import(u)') as (u: string) => Promise<{ loadPyodide: (opts: { indexURL: string }) => Promise<PyodideInstance> }>
      const module = await importModule(indexURL + 'pyodide.mjs')
      const instance = await module.loadPyodide({ indexURL })
      instance.runPython(HARNESS_PY)
      pyodide = instance
      return instance
    })()
  }
  return initPromise
}

self.onmessage = async (event: MessageEvent<{ type?: string; id?: number; payload?: string }>) => {
  if (event.data.type === 'init') {
    try {
      await ensurePyodide()
      self.postMessage({ type: 'ready' })
    } catch (error) {
      self.postMessage({ type: 'init-error', error: String(error) })
    }
    return
  }

  const { id, payload } = event.data
  if (id === undefined || payload === undefined) return
  try {
    const py = await ensurePyodide()
    const result = JSON.parse(py.globals.get('idearena_execute')(payload))
    self.postMessage({ id, result })
  } catch (error) {
    self.postMessage({ id, error: String(error) })
  }
}
