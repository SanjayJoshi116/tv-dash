import { parseSeriesCsv } from './parseSeriesCsv'
import { csvSize, csvText, type CsvInput } from './csvInput'
import type { ParseWorkerMessage } from '../workers/parseCsv.worker'

export type ParseResult = ReturnType<typeof parseSeriesCsv>

// Below this many characters (~0.5 MB; for a Blob, bytes) the main thread parses it; above, a worker.
// v0.4.118 (`npm run bench`): a main-thread parse costs ~110 ms per 1M chars, so 500k ≈ 55 ms — about
// the longest task worth blocking the page for (it was 1M, a guess: ~110 ms)
export const WORKER_MIN_CHARS = 500_000

export type { CsvInput }

// The worker module; overridable in tests
type WorkerFactory = () => Worker
const defaultFactory: WorkerFactory = () =>
  new Worker(new URL('../workers/parseCsv.worker.ts', import.meta.url), { type: 'module' })

export interface ParseCsvOptions {
  createWorker?: WorkerFactory
  // Told once which path actually parsed (true = the worker; a worker that fails to start or load
  // reports false) — for the load timing
  onStrategy?: (worker: boolean) => void
  // Whole percent of the text processed (worker parses only: never on the main thread), increasing
  onProgress?: (percent: number) => void
}

// parseSeriesCsv with the same result and errors, but off the main thread for big files, so the page
// stays responsive (the worker parses row by row with the same rules and reports progress). Small
// files, no Worker support, or a worker that fails to start → main thread, no progress.
// One short-lived worker per parse (a rare operation): terminated as soon as it answers.
export function parseCsvAsync(input: CsvInput, { createWorker = defaultFactory, onStrategy, onProgress }: ParseCsvOptions = {}): Promise<ParseResult> {
  const onMainThread = async () => {
    const text = await csvText(input)
    onStrategy?.(false)
    return parseSeriesCsv(text)
  }
  if (csvSize(input) < WORKER_MIN_CHARS || typeof Worker === 'undefined') {
    return Promise.resolve().then(onMainThread)
  }
  return new Promise<ParseResult>((resolve, reject) => {
    let worker: Worker
    try {
      worker = createWorker()
    } catch {
      onMainThread().then(resolve, reject)
      return
    }
    worker.onmessage = (e: MessageEvent<ParseWorkerMessage>) => {
      const msg = e.data
      if ('progress' in msg) {
        onProgress?.(msg.progress)
        return
      }
      worker.terminate()
      onStrategy?.(true)
      if (msg.ok) resolve(msg.result)
      else reject(new Error(msg.message))
    }
    // The worker script itself failed (load / syntax error) — parse here instead (a Blob is still
    // readable: it's posted by reference — no copy of its bytes here — not transferred)
    worker.onerror = ev => {
      ev.preventDefault()
      worker.terminate()
      onMainThread().then(resolve, reject)
    }
    worker.postMessage(input)
  })
}
