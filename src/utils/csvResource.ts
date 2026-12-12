// The fetch lifecycle of one CSV URL, independent of what the CSV contains and of React: the full
// load (retries, timeout, error classification), the background refresh (validators, 304, one at a
// time), staleness (a newer load / cancel / dispose makes an older answer stale) and the text +
// validators behind the current data. The TV data store (data/tvDataStore.ts) keeps the source
// switching (saved copy, local file, demo) and the published state.
import { FETCH_TIMEOUT_MS, HttpError, type TvDataError } from './dataError'
import { conditionalHeaders, fetchText, type Validators } from './csvFetch'
import { errorMessage } from './errorMessage'
import { RETRY_DELAYS_MS, isTransient, timeoutSignal, waitUnlessAborted } from './retry'
import { fetchTimer, timedParse, type FetchTiming } from './loadTiming'

// How a background refresh ended: applied, failed (the current data stays), or superseded by a
// newer load / cancel / dispose
export type RefreshOutcome = 'ok' | 'failed' | 'superseded'

// A successful load or refresh. `parsed: null` = the text is the current one (a 304, or a 200 with
// the same text) — nothing was parsed, the data stays the same object.
export interface CsvLoaded<T> {
  via: 'load' | 'refresh'
  text: string
  parsed: T | null
  validators: Validators
  at: number
  fetch: FetchTiming
  parseMs: number | null
  worker: boolean
}

export interface CsvResourceOptions<T, P = never> {
  url: string
  // Throws for a file that can't be read; `onStrategy(worker)` says which path parsed (timing);
  // `onPartial` (given for a full load only) takes what is parsed so far
  parse: (
    text: string,
    onStrategy: (worker: boolean) => void,
    onPartial?: (partial: P) => void
  ) => Promise<T>
  // A full load's parse so far (progressive first paint), while the load isn't stale
  onPartial?: (partial: P) => void
  timeoutMs?: number
  retryDelays?: readonly number[]
  // Called synchronously once a load / refresh is known not to be stale
  onLoaded: (loaded: CsvLoaded<T>) => void
  // The full load failed (after its retries) — the text and validators are forgotten first
  onFailed: (error: TvDataError) => void
  // A refresh failed (not superseded); the current data stays
  onRefreshFailed?: () => void
  onRefreshingChange?: (refreshing: boolean) => void
}

export interface CsvResource {
  // Full load (Retry): supersedes any load / refresh; reports onLoaded or onFailed
  load: () => void
  // Background reload with the current validators; one at a time (a second call shares the first);
  // resolves true once onLoaded ran, false on failure / superseded / disposed
  refresh: () => Promise<RefreshOutcome>
  // Abort the running load and refresh (their late answers become stale)
  cancel: () => void
  // The current text + validators came from elsewhere (the saved copy): refresh revalidates them
  seed: (text: string, validators: Validators) => void
  // Nothing current (another source / a failed load)
  forget: () => void
  // Stop for good: everything running becomes stale, load / refresh do nothing
  dispose: () => void
}

// Thrown by the parse stage, so a failure is classified by where it happened, not by its text
class ParseStageError extends Error {}

function classify(err: unknown, timedOut: boolean, timeoutMs: number): TvDataError {
  if (timedOut) return { kind: 'timeout', message: `No response within ${timeoutMs / 1000}s` }
  if (err instanceof HttpError)
    return {
      kind: 'http',
      status: err.status,
      message: err.message,
      ...(err.webPage ? { webPage: true as const } : {}),
    }
  if (err instanceof ParseStageError) return { kind: 'parse', message: err.message }
  return { kind: 'network', message: errorMessage(err) }
}

export function createCsvResource<T, P = never>(options: CsvResourceOptions<T, P>): CsvResource {
  const timeoutMs = options.timeoutMs ?? FETCH_TIMEOUT_MS
  const retryDelays = options.retryDelays ?? RETRY_DELAYS_MS
  let disposed = false
  // The running full load's controller; an answer is stale once this no longer points at it
  let loadController: AbortController | null = null
  // The running refresh (stale when replaced / nulled); a second refresh shares its promise
  let running: { controller: AbortController; promise: Promise<RefreshOutcome> } | null = null
  // The text behind the current data (an unchanged text isn't parsed again — the data keeps its
  // identity) and its validators, recorded only after a successful parse
  let lastText: string | null = null
  let validators: Validators | null = null

  const forget = () => {
    lastText = null
    validators = null
  }

  const cancel = () => {
    loadController?.abort()
    loadController = null
    running?.controller.abort()
    running = null
  }

  // Parse (unless it's the current text) — a parse error throws before anything is recorded, so a
  // broken file is never remembered as current. Returns the payload, or null when stale by then.
  const parseNew = async (
    via: CsvLoaded<T>['via'],
    text: string,
    v: Validators,
    fetch: FetchTiming,
    isStale: () => boolean
  ): Promise<CsvLoaded<T> | null> => {
    let parsed: T | null = null
    let parseMs: number | null = null
    let worker = false
    if (text !== lastText) {
      try {
        ;({
          result: parsed,
          parseMs,
          worker,
        } = await timedParse((onStrategy) =>
          options.parse(
            text,
            onStrategy,
            // Only a full load paints early (a refresh never shows partial data over the current)
            via === 'load' && options.onPartial
              ? (partial) => {
                  if (!isStale()) options.onPartial?.(partial)
                }
              : undefined
          )
        ))
      } catch (err) {
        throw new ParseStageError(errorMessage(err))
      }
    }
    if (isStale()) return null
    lastText = text
    validators = v
    return { via, text, parsed, validators: v, at: Date.now(), fetch, parseMs, worker }
  }

  const load = () => {
    if (disposed) return
    // A full (re)load supersedes the previous one and a background refresh
    cancel()
    const controller = new AbortController()
    loadController = controller
    const isStale = () => disposed || loadController !== controller

    // One attempt: download (timed) + parse (not timed — a slow parse is not "the server didn't
    // respond"). Unconditional from our side: the full load must produce data (a 304 here would be a
    // broken server). `no-cache`: the browser revalidates any HTTP-cached copy with the server first,
    // so a heuristically cached stale file is never used unchecked (an unchanged one costs a 304)
    const attempt = async (): Promise<
      { ok: true } | { ok: false; err: unknown; timedOut: boolean }
    > => {
      const timeout = timeoutSignal(controller.signal, timeoutMs)
      const fetched = fetchTimer()
      try {
        const res = await fetchText(options.url, timeout.signal, { cache: 'no-cache' })
        timeout.clear()
        if (isStale()) return { ok: true }
        if (res.kind === 'not-modified') throw new Error('Unexpected 304 Not Modified')
        const loaded = await parseNew('load', res.text, res.validators, fetched(), isStale)
        if (loaded) options.onLoaded(loaded)
        return { ok: true }
      } catch (err) {
        return { ok: false, err, timedOut: timeout.timedOut() }
      } finally {
        timeout.clear()
      }
    }

    void (async () => {
      // Network errors / 5xx get retryDelays.length more attempts; not found / parse / timeout fail
      // at once, and nothing is retried while offline
      for (let i = 0; ; i++) {
        const result = await attempt()
        if (result.ok || isStale()) return
        const delay = retryDelays[i]
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false
        if (delay !== undefined && !offline && isTransient(result.err, result.timedOut)) {
          // A newer load / cancel / dispose aborts the controller: the wait ends and nothing runs
          if (!(await waitUnlessAborted(delay, controller.signal)) || isStale()) return
          continue
        }
        forget()
        options.onFailed(classify(result.err, result.timedOut, timeoutMs))
        return
      }
    })()
  }

  // Background reload: `no-store` (past the HTTP cache) with our own validators — "not modified" only
  // confirms the current text (nothing parsed). Not retried: the next tab return / Refresh data covers
  // a failed refresh. Resolves how it ended: applied, failed, or superseded (stale / disposed).
  const refresh = (): Promise<RefreshOutcome> => {
    if (disposed) return Promise.resolve('superseded')
    if (running) return running.promise
    const controller = new AbortController()
    const isStale = () => disposed || running?.controller !== controller
    const timeout = timeoutSignal(controller.signal, timeoutMs)
    options.onRefreshingChange?.(true)

    const fetched = fetchTimer()
    const promise = fetchText(options.url, timeout.signal, {
      cache: 'no-store',
      headers: conditionalHeaders(validators),
    })
      .then(async (res) => {
        timeout.clear() // download done; the parse isn't timed
        const textTime = fetched()
        if (isStale()) return false
        // "Not modified" confirms the current text (only meaningful for data we hold): parseNew then
        // parses nothing and reports `parsed: null`
        if (res.kind === 'not-modified' && (lastText === null || !validators)) return false
        const [text, v] =
          res.kind === 'not-modified'
            ? [lastText as string, validators as Validators]
            : [res.text, res.validators]
        const loaded = await parseNew('refresh', text, v, textTime, isStale)
        if (!loaded) return false
        options.onLoaded(loaded)
        return true
      })
      .catch(() => false)
      .then((ok): RefreshOutcome => {
        if (ok) return 'ok'
        if (isStale()) return 'superseded'
        options.onRefreshFailed?.()
        return 'failed'
      })
      .finally(() => {
        timeout.clear()
        if (running?.controller === controller) running = null
        if (!disposed) options.onRefreshingChange?.(false)
      })
    running = { controller, promise }
    return promise
  }

  return {
    load,
    refresh,
    cancel,
    seed: (text, v) => {
      lastText = text
      validators = v
    },
    forget,
    dispose: () => {
      disposed = true
      cancel()
    },
  }
}
