// Parses a big CSV off the main thread (utils/parseCsvAsync.ts) — row by row with the same rules as
// the main-thread parse (parseSeriesCsvSteps — identical result, pinned by a parity test), posting
// progress while it goes. One message in (the text); progress messages, then one result out.
import { parseSeriesCsvSteps } from '../utils/parseSeriesCsv'

export type ParseWorkerResult =
  | { ok: true; result: ReturnType<typeof parseSeriesCsvSteps> }
  | { ok: false; message: string }

// Whole percent processed so far
export type ParseWorkerProgress = { progress: number }

export type ParseWorkerMessage = ParseWorkerResult | ParseWorkerProgress

// At most one progress message per this interval, and only when the whole percent changed
export const PROGRESS_INTERVAL_MS = 100

self.onmessage = (e: MessageEvent<string>) => {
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
    reply = { ok: true, result: parseSeriesCsvSteps(e.data, f => post(Math.floor(f * 100))) }
  } catch (err) {
    reply = { ok: false, message: err instanceof Error ? err.message : String(err) }
  }
  self.postMessage(reply)
}
