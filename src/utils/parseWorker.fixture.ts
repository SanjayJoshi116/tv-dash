import { csvText } from './csvInput'
import { parseSeriesCsv } from './parseSeriesCsv'
import { WORKER_MIN_CHARS } from './parseCsvAsync'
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

// An in-process stand-in for src/workers/parseCsv.worker.ts — same message protocol: progress
// messages, then the result (or the parser's error). `hold`: the result waits for release() (one per
// worker, in creation order) and the progress arrives on a timer; otherwise everything answers in a
// microtask. Stub it with vi.stubGlobal('Worker', w.Worker) or pass `() => new w.Worker()`.
export function fakeParseWorker({
  progress = [0, 40, 100],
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
    // What the last postMessage carried (a string, or a Blob read by the worker)
    received: unknown = undefined
    private async answer(input: string | Blob) {
      try {
        const text = await csvText(input)
        this.emit({ ok: true, result: parseSeriesCsv(text) })
      } catch (err) {
        this.emit({ ok: false, message: (err as Error).message })
      }
    }
    postMessage(input: string | Blob) {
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
