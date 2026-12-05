import { parseSeriesCsv } from './parseSeriesCsv'
import { csvSize, csvText, type CsvInput } from './csvInput'
import type { ParseWorkerMessage, ParseWorkerRequest } from '../workers/parseCsv.worker'
import type { TvData } from '../types/series'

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
  // The parse is no longer wanted (a newer open, a source switch, the store shut down): the worker
  // is terminated at once and the promise rejects with an AbortError
  signal?: AbortSignal
  // Progressive first paint (v0.4.208): the first PARTIAL_ROWS rows of a bigger file, once, while
  // the rest is parsed — worker parses only; never the warnings (the result has them, and every row)
  onPartial?: (rows: TvData) => void
}

const aborted = () => new DOMException('The parse was superseded', 'AbortError')
export const isAbortError = (err: unknown): boolean =>
  err instanceof DOMException && err.name === 'AbortError'

// parseSeriesCsv with the same result and errors, but off the main thread for big files, so the page
// stays responsive (the worker parses row by row with the same rules and reports progress). Small
// files, no Worker support, or a worker that fails to start → main thread, no progress.
// One short-lived worker per parse (a rare operation): terminated as soon as it answers, or as soon
// as `signal` aborts. A main-thread parse checks the signal before and after (it isn't chunked).
export function parseCsvAsync(
  input: CsvInput,
  {
    createWorker = defaultFactory,
    onStrategy,
    onProgress,
    threshold = workerThreshold(deviceEnv()),
    signal,
    onPartial,
  }: ParseCsvOptions = {}
): Promise<ParseResult> {
  if (signal?.aborted) return Promise.reject(aborted())
  const onMainThread = async () => {
    const text = await csvText(input)
    if (signal?.aborted) throw aborted()
    onStrategy?.(false)
    const result = parseSeriesCsv(text)
    if (signal?.aborted) throw aborted()
    return result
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
    // Settles once: the worker's answer, its failure fallback, or the abort — whichever comes first
    let settled = false
    const finish = (settle: () => void) => {
      if (settled) return
      settled = true
      signal?.removeEventListener('abort', onAbort)
      settle()
    }
    function onAbort() {
      worker.terminate()
      finish(() => reject(aborted()))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
    worker.onmessage = (e: MessageEvent<ParseWorkerMessage>) => {
      const msg = e.data
      if (settled) return
      if ('progress' in msg) {
        onProgress?.(msg.progress)
        return
      }
      if ('partial' in msg) {
        onPartial?.(msg.partial)
        return
      }
      worker.terminate()
      onStrategy?.(true)
      finish(() => (msg.ok ? resolve(msg.result) : reject(new Error(msg.message))))
    }
    // The worker script itself failed (load / syntax error) — parse here instead (a Blob is still
    // readable: it's posted by reference — no copy of its bytes here — not transferred)
    worker.onerror = (ev) => {
      ev.preventDefault()
      worker.terminate()
      // The fallback still honours the signal (checked before and after its parse)
      finish(() => void onMainThread().then(resolve, reject))
    }
    const request: ParseWorkerRequest = onPartial ? { input, partial: true } : input
    worker.postMessage(request)
  })
}
