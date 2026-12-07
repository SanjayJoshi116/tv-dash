import { csvText } from './csvInput'
import { parseSeriesCsv } from './parseSeriesCsv'
import { WORKER_MIN_CHARS } from './parseCsvAsync'
import type { ParseWorkerRequest } from '../workers/parseCsv.worker'
import { VALID_ROW, csv, withId } from './parseSeriesCsv.fixture'

// A CSV past the worker threshold (WORKER_MIN_CHARS): many valid rows with distinct TV IDs
export function bigCsv(minChars = WORKER_MIN_CHARS): string {
  const rows: string[] = []
  for (let i = 1, length = 0; length < minChars; i++) {
    const r = withId(String(i), VALID_ROW)
    rows.push(r)
    length += r.length + 1
  }
  return csv(...rows)
}

// A CSV of exactly `n` rows (benchmarks, v0.4.118): distinct TV IDs and names, genres / networks /
// creators drawn from small pools in a fixed pattern, so count maps have realistic spread
export function rowsCsv(n: number): string {
  const GENRES = [
    '"Drama,Crime"',
    'Comedy',
    '"Sci-Fi & Fantasy,Drama"',
    'Animation',
    '"Crime,Mystery"',
    'Documentary',
  ]
  const NETWORKS = ['AMC', 'HBO', 'BBC One', 'Netflix', 'FX']
  const rows: string[] = []
  for (let i = 1; i <= n; i++) {
    rows.push(
      withId(String(i), VALID_ROW)
        .replace('Breaking Bad', `Show ${i}`)
        .replace('"Drama,Crime"', GENRES[i % GENRES.length]!)
        .replace('Vince Gilligan', `Creator ${i % 97}`)
        .replace(',AMC,', `,${NETWORKS[i % NETWORKS.length]},`)
    )
  }
  return csv(...rows)
}

// An in-process stand-in for src/workers/parseCsv.worker.ts — scripted, not timed: the scripted
// progress list, then (when asked for) the partial rows, then the result (or the parser's error).
// The real order (pinned by src/workers/parseCsv.worker.test.ts, the contract): progress 0 first,
// then throttled whole percents interleaved with the partial, then the result; 100 is not
// guaranteed — so the default list stops short of it, and no test may rely on a 100. `hold`: the
// result waits for release() (one per worker, in creation order; with partial rows sent, a first
// release() sends them and a second the result) and the progress arrives on a timer; otherwise
// everything answers in a microtask. Stub it with vi.stubGlobal('Worker', w.Worker) or pass `() => new w.Worker()`.
export function fakeParseWorker({
  progress = [0, 40],
  hold = false,
}: { progress?: number[]; hold?: boolean } = {}) {
  const held: (() => void)[] = []
  const created: FakeParseWorker[] = []

  class FakeParseWorker {
    onmessage: ((e: MessageEvent) => void) | null = null
    onerror: ((e: ErrorEvent) => void) | null = null
    terminated = false
    constructor() {
      created.push(this)
    }
    private emit(data: unknown) {
      this.onmessage?.({ data } as MessageEvent)
    }
    // What the last postMessage carried (a string, or a Blob read by the worker — or, with partial
    // rows asked for, `{ input, partial: true }`)
    received: unknown = undefined
    private async answer(request: ParseWorkerRequest) {
      const partial = typeof request === 'object' && 'partial' in request
      const input = partial ? request.input : request
      let reply: unknown
      let sentPartial = false
      try {
        const text = await csvText(input)
        const onPartial = partial
          ? (rows: unknown[]) => {
              sentPartial = true
              this.emit({ partial: rows })
            }
          : undefined
        reply = { ok: true, result: parseSeriesCsv(text, undefined, onPartial) }
      } catch (err) {
        reply = { ok: false, message: (err as Error).message }
      }
      // Held, with partial rows sent: the result waits for one more release() — the partial state
      // can be looked at in between
      if (hold && sentPartial) held.unshift(() => this.emit(reply))
      else this.emit(reply)
    }
    postMessage(input: ParseWorkerRequest) {
      this.received = input
      if (hold) {
        setTimeout(() => progress.forEach((p) => this.emit({ progress: p })), 0)
        held.push(() => void this.answer(input))
        return
      }
      queueMicrotask(() => {
        progress.forEach((p) => this.emit({ progress: p }))
        void this.answer(input)
      })
    }
    terminate() {
      this.terminated = true
    }
  }

  return {
    Worker: FakeParseWorker,
    created,
    // Answer the oldest held parse
    release: () => held.shift()?.(),
  }
}
