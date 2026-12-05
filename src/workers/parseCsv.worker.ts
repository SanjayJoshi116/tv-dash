// Parses a big CSV off the main thread (utils/parseCsvAsync.ts) — the same parseSeriesCsv as the main
// thread, posting progress while it goes. One message in (a CsvInput: the text, or a File the user
// opened, read here — or `{ input, partial: true }` to also get the rows as they're parsed); progress
// (and partial) messages, then one result out.
import { parseSeriesCsv } from '../utils/parseSeriesCsv'
import { csvText, type CsvInput } from '../utils/csvInput'
import type { TvSeries } from '../types/series'

export type ParseWorkerResult =
  { ok: true; result: ReturnType<typeof parseSeriesCsv> } | { ok: false; message: string }

// Whole percent processed so far
export type ParseWorkerProgress = { progress: number }

// The first PARTIAL_ROWS kept rows of a bigger file, sent once (the result has them all again)
export type ParseWorkerPartial = { partial: TvSeries[] }

export type ParseWorkerMessage = ParseWorkerResult | ParseWorkerProgress | ParseWorkerPartial

// What the worker is sent: the input alone, or with partial rows asked for
export type ParseWorkerRequest = CsvInput | { input: CsvInput; partial: true }

const isPartialRequest = (r: ParseWorkerRequest): r is { input: CsvInput; partial: true } =>
  typeof r === 'object' && 'partial' in r && 'input' in r

// At most one progress message per this interval, and only when the whole percent changed
export const PROGRESS_INTERVAL_MS = 100

self.onmessage = async (e: MessageEvent<ParseWorkerRequest>) => {
  const request = e.data
  const input = isPartialRequest(request) ? request.input : request
  const onPartial = isPartialRequest(request)
    ? (rows: TvSeries[]) => self.postMessage({ partial: rows } satisfies ParseWorkerPartial)
    : undefined
  let lastPercent = -1
  let lastPost = 0
  const post = (percent: number, force = false) => {
    const t = performance.now()
    if (percent === lastPercent || (!force && t - lastPost < PROGRESS_INTERVAL_MS)) return
    lastPercent = percent
    lastPost = t
    self.postMessage({ progress: percent } satisfies ParseWorkerProgress)
  }
  post(0, true)
  let reply: ParseWorkerResult
  try {
    const text = await csvText(input)
    reply = { ok: true, result: parseSeriesCsv(text, (f) => post(Math.floor(f * 100)), onPartial) }
  } catch (err) {
    reply = { ok: false, message: err instanceof Error ? err.message : String(err) }
  }
  self.postMessage(reply)
}
