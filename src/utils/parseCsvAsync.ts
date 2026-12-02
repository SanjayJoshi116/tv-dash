import { parseSeriesCsv } from './parseSeriesCsv'
import type { ParseWorkerResult } from '../workers/parseCsv.worker'

export type ParseResult = ReturnType<typeof parseSeriesCsv>

// Below this many characters (~1 MB) the main thread is faster than starting a worker
export const WORKER_MIN_CHARS = 1_000_000

// The worker module; overridable in tests
type WorkerFactory = () => Worker
const defaultFactory: WorkerFactory = () =>
  new Worker(new URL('../workers/parseCsv.worker.ts', import.meta.url), { type: 'module' })

// parseSeriesCsv with the same result and errors, but off the main thread for big files, so the page
// stays responsive. Small files, no Worker support, or a worker that fails to start → main thread.
// One short-lived worker per parse (a rare operation): terminated as soon as it answers.
export function parseCsvAsync(text: string, createWorker: WorkerFactory = defaultFactory): Promise<ParseResult> {
  const onMainThread = () => parseSeriesCsv(text)
  if (text.length < WORKER_MIN_CHARS || typeof Worker === 'undefined') {
    return Promise.resolve().then(onMainThread)
  }
  return new Promise<ParseResult>((resolve, reject) => {
    let worker: Worker
    try {
      worker = createWorker()
    } catch {
      resolve(onMainThread())
      return
    }
    worker.onmessage = (e: MessageEvent<ParseWorkerResult>) => {
      worker.terminate()
      if (e.data.ok) resolve(e.data.result)
      else reject(new Error(e.data.message))
    }
    // The worker script itself failed (load / syntax error) — parse here instead
    worker.onerror = ev => {
      ev.preventDefault()
      worker.terminate()
      try {
        resolve(onMainThread())
      } catch (err) {
        reject(err)
      }
    }
    worker.postMessage(text)
  })
}
