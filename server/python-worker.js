import { parentPort } from 'node:worker_threads'
import { loadPyodide } from 'pyodide'
import { HARNESS_PY } from '../shared/runner.js'

const pyodide = await loadPyodide()
pyodide.runPython(HARNESS_PY)
parentPort.postMessage({ ready: true })

parentPort.on('message', ({ id, payload }) => {
  try {
    const result = pyodide.globals.get('idearena_execute')(payload)
    parentPort.postMessage({ id, result: JSON.parse(result) })
  } catch (error) {
    parentPort.postMessage({ id, error: String(error) })
  }
})
