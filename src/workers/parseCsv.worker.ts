// Parses a big CSV off the main thread (utils/parseCsvAsync.ts) — the same pure parser, so the result
// is identical to a main-thread parse. One message in (the text), one out.
import { parseSeriesCsv } from '../utils/parseSeriesCsv'

export type ParseWorkerResult =
  | { ok: true; result: ReturnType<typeof parseSeriesCsv> }
  | { ok: false; message: string }

self.onmessage = (e: MessageEvent<string>) => {
  let reply: ParseWorkerResult
  try {
    reply = { ok: true, result: parseSeriesCsv(e.data) }
  } catch (err) {
    reply = { ok: false, message: err instanceof Error ? err.message : String(err) }
  }
  self.postMessage(reply)
}
