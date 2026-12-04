import { parseSeriesCsv } from './parseSeriesCsv'
import { csvSize, csvText, type CsvInput } from './csvInput'
import type { ParseWorkerMessage } from '../workers/parseCsv.worker'

export type ParseResult = ReturnType<typeof parseSeriesCsv>

// Below this many characters (~0.5 MB; for a Blob, bytes) the main thread parses it; above, a worker
// (a quarter of it on a low-end device: workerThreshold).
// v0.4.118 (`npm run bench`): a main-thread parse costs ~110 ms per 1M chars, so 500k ≈ 55 ms — about
// the longest task worth blocking the page for (it was 1M, a guess: ~110 ms)
export const WORKER_MIN_CHARS = 500_000

// What the threshold depends on (from `navigator`, where present)
export interface DeviceEnv {
  cores?: number
  memoryGb?: number
}

// v0.4.130: the size from which a worker parses. A low-end device (≤ 4 cores or ≤ 4 GB, where the
// browser says) parses ~3–4× slower, so it switches at a quarter (125k ≈ 50 ms there). Absent values
// don't count (Firefox / Safari have no deviceMemory). A Blob's size is bytes, compared as is: UTF-8
// overstates non-Latin text, which only moves such a file to the worker sooner — the safe side
export function workerThreshold({ cores, memoryGb }: DeviceEnv = {}): number {
  const lowEnd = (cores != null && cores <= 4) || (memoryGb != null && memoryGb <= 4)
  return lowEnd ? WORKER_MIN_CHARS / 4 : WORKER_MIN_CHARS
}

// This device's values (read once per parse)
function deviceEnv(): DeviceEnv {
  if (typeof navigator === 'undefined') return {}
  const nav = navigator as Navigator & { deviceMemory?: number }
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined)
  const cores = num(nav.hardwareConcurrency)
  const memoryGb = num(nav.deviceMemory)
  // An unknown value is left out (DeviceEnv fields are absent, never undefined)
  return { ...(cores != null ? { cores } : {}), ...(memoryGb != null ? { memoryGb } : {}) }
}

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
  // The size threshold; default workerThreshold(this device). Overridable in tests
  threshold?: number
  // Whole percent of the text processed (worker parses only: never on the main thread), increasing
  onProgress?: (percent: number) => void
}

// parseSeriesCsv with the same result and errors, but off the main thread for big files, so the page
// stays responsive (the worker parses row by row with the same rules and reports progress). Small
// files, no Worker support, or a worker that fails to start → main thread, no progress.
// One short-lived worker per parse (a rare operation): terminated as soon as it answers.
export function parseCsvAsync(
  input: CsvInput,
  {
    createWorker = defaultFactory,
    onStrategy,
    onProgress,
    threshold = workerThreshold(deviceEnv()),
  }: ParseCsvOptions = {}
): Promise<ParseResult> {
  const onMainThread = async () => {
    const text = await csvText(input)
    onStrategy?.(false)
    return parseSeriesCsv(text)
  }
  if (csvSize(input) < threshold || typeof Worker === 'undefined') {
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
    worker.onerror = (ev) => {
      ev.preventDefault()
      worker.terminate()
      onMainThread().then(resolve, reject)
    }
    worker.postMessage(input)
  })
}
