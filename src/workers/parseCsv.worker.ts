// Parses a big CSV off the main thread (utils/parseCsvAsync.ts) — the same parseSeriesCsv as the main
// thread, posting progress while it goes. One message in (a CsvInput: the text, or a File the user
// opened, read here); progress messages, then one result out.
import { parseSeriesCsv } from '../utils/parseSeriesCsv'
import { csvText, type CsvInput } from '../utils/csvInput'

export type ParseWorkerResult =
  | { ok: true; result: ReturnType<typeof parseSeriesCsv> }
  | { ok: false; message: string }

// Whole percent processed so far
export type ParseWorkerProgress = { progress: number }

export type ParseWorkerMessage = ParseWorkerResult | ParseWorkerProgress

// At most one progress message per this interval, and only when the whole percent changed
export const PROGRESS_INTERVAL_MS = 100

self.onmessage = async (e: MessageEvent<CsvInput>) => {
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
    const text = await csvText(e.data)
    reply = { ok: true, result: parseSeriesCsv(text, f => post(Math.floor(f * 100))) }
  } catch (err) {
    reply = { ok: false, message: err instanceof Error ? err.message : String(err) }
  }
  self.postMessage(reply)
}
