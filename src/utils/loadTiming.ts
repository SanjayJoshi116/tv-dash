// Load timing as User Timing entries (DevTools → Performance, `performance.getEntriesByName`). Nothing
// is sent anywhere. Every call is guarded: a browser without the options form of
// `performance.measure` (old Safari) just records nothing — loading never depends on it.

// Where published data came from: the server ('network'), the saved copy of the server's file at boot
// ('cache'), a file the user opened ('local'), or the dev demo set ('demo')
export type LoadOrigin = 'network' | 'cache' | 'local' | 'demo'

// The last successful load: getting the text (request / IndexedDB read / file read / demo import)
// and parsing it (`null` when nothing was parsed — a 304, or the same text again)
export interface LoadTiming {
  origin: LoadOrigin
  fetchMs: number
  parseMs: number | null
  // The parse ran in a background worker
  worker: boolean
}

export const MEASURE = {
  fetch: 'tvdash:fetch',
  parse: 'tvdash:parse',
  dataShown: 'tvdash:data-shown',
  firstChart: 'tvdash:first-chart',
} as const

const perf = (): Performance | null => (typeof performance !== 'undefined' ? performance : null)

// Milliseconds since the page started loading
export const now = (): number => perf()?.now() ?? 0

// How long getting a load's text took (request / IndexedDB read / file read / demo import)
export interface FetchTiming {
  start: number
  ms: number
}
// Started now; call the result when the text is in
export const fetchTimer = () => {
  const start = now()
  return (): FetchTiming => ({ start, ms: now() - start })
}

// Run a parse that reports its path (`onStrategy(worker)`), timed: the one place parse timing is taken
export async function timedParse<T>(run: (onStrategy: (worker: boolean) => void) => Promise<T>): Promise<{ result: T; parseMs: number; worker: boolean }> {
  let worker = false
  const start = now()
  const result = await run(w => { worker = w })
  return { result, parseMs: now() - start, worker }
}

// One measure from `start` to `end` (ms on the performance clock). The previous measure of the same
// name is cleared first, so a long session keeps only the latest load's pair.
export function recordMeasure(name: string, start: number, end: number, detail?: Record<string, unknown>): void {
  const p = perf()
  if (!p || typeof p.measure !== 'function') return
  try {
    p.clearMeasures?.(name)
    p.measure(name, { start, end, detail })
  } catch {
    // No options form / invalid range: timing is best effort
  }
}

// A finished load's two measures; `parseMs: null` → the request only
export function recordLoad(timing: LoadTiming, fetchStart: number, bytes: number): void {
  const fetchEnd = fetchStart + timing.fetchMs
  const detail = { origin: timing.origin, worker: timing.worker, bytes }
  recordMeasure(MEASURE.fetch, fetchStart, fetchEnd, detail)
  if (timing.parseMs !== null) recordMeasure(MEASURE.parse, fetchEnd, fetchEnd + timing.parseMs, detail)
}

// Once per page load: from the start of the page load (time origin, 0) to now
function once(name: string): () => void {
  let done = false
  return () => {
    if (done) return
    done = true
    recordMeasure(name, 0, now())
  }
}

// The first data on screen / the first chart drawn (module flags: once per page load)
export let markDataShown = once(MEASURE.dataShown)
export let markFirstChart = once(MEASURE.firstChart)

// Tests: arm the once-per-page-load milestones again
export function resetMilestones(): void {
  markDataShown = once(MEASURE.dataShown)
  markFirstChart = once(MEASURE.firstChart)
}

// "fetch 84 ms · parse 31 ms" (dev tooltip); parse omitted when nothing was parsed
export function formatLoadTiming(t: LoadTiming): string {
  const ms = (v: number) => `${Math.round(v)} ms`
  const parse = t.parseMs === null ? '' : ` · parse ${ms(t.parseMs)}${t.worker ? ' (worker)' : ''}`
  return `fetch ${ms(t.fetchMs)}${parse}`
}
