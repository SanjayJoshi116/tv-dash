import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { TvSeries } from '../types/series'
import type { CsvWarning } from '../utils/parseSeriesCsv'
import { parseCsvAsync, type ParseResult } from '../utils/parseCsvAsync'
import { CSV_URL } from '../constants/paths'
import { FETCH_TIMEOUT_MS, HttpError, type TvDataError } from '../utils/dataError'
import type { DataSource, LocalFollow, LocalRefreshResult, OpenFileResult, TvDataState } from '../context/useTvDataContext'
import {
  deleteCachedCsv,
  deleteLocalSource,
  readCachedCsv,
  readLocalSource,
  writeCachedCsv,
  writeLocalSource,
} from '../utils/csvCache'
import { isCsvFile } from '../utils/dataSourceEvents'
import { errorMessage } from '../utils/errorMessage'

// The server's cache validators for the current text — sent back by a background refresh so an
// unchanged file is a 304 (no download, no parse)
interface Validators {
  etag: string | null
  lastModified: string | null
}
const NO_VALIDATORS: Validators = { etag: null, lastModified: null }

type CsvResponse = { kind: 'not-modified' } | { kind: 'text'; text: string; validators: Validators }

// The CSV's text (HttpError thrown for a non-2xx answer), or "not modified" for a conditional
// request. Both the full load and the background refresh go through it.
async function fetchCsv(signal: AbortSignal, init?: RequestInit): Promise<CsvResponse> {
  const r = await fetch(CSV_URL, { ...init, signal })
  if (r.status === 304) return { kind: 'not-modified' }
  if (!r.ok) throw new HttpError(r.status, r.statusText)
  const validators = { etag: r.headers?.get('ETag') ?? null, lastModified: r.headers?.get('Last-Modified') ?? null }
  return { kind: 'text', text: await r.text(), validators }
}

// Conditional-request headers for the validators we have (none → a plain request)
function conditionalHeaders(v: Validators | null): Record<string, string> {
  const h: Record<string, string> = {}
  if (v?.etag) h['If-None-Match'] = v.etag
  if (v?.lastModified) h['If-Modified-Since'] = v.lastModified
  return h
}

// Thrown by the parse stage, so a load failure is classified by where it happened, not by its text
class ParseStageError extends Error {}

// A local file bigger than this is refused before it's read
export const MAX_LOCAL_CSV_BYTES = 20 * 1024 * 1024

const SITE: DataSource = { kind: 'site' }

// Dev builds only: `?data=demo` shows the bundled synthetic dataset for the visit (never saved)
const demoRequested = () => import.meta.env.DEV && new URLSearchParams(window.location.search).get('data') === 'demo'

// Where published data came from: the server ('network'), the saved copy of the server's file at boot
// ('cache'), a file the user opened ('local'), or the dev demo set ('demo')
type Origin = 'network' | 'cache' | 'local' | 'demo'

export function useTvDataSource(): TvDataState {
  const [data, setData] = useState<TvSeries[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<TvDataError | null>(null)
  // Skipped-row warnings from the last successful parse — surfaced as a banner by AppLayout
  const [warnings, setWarnings] = useState<CsvWarning[]>([])
  // When the current data was loaded (ms since epoch) — the header's "Loaded 2 min ago"
  const [loadedAt, setLoadedAt] = useState<number | null>(null)
  // A background refresh is running (the header's spinning Refresh button)
  const [refreshing, setRefreshing] = useState(false)
  // The data on screen is the saved copy from a previous visit, not yet confirmed by the server
  // (internal — only decides whether a failed check sets revalidateFailed)
  const fromCacheRef = useRef(false)
  // …and the background check after that instant start failed (StaleDataNotice)
  const [revalidateFailed, setRevalidateFailed] = useState(false)
  // Where the data comes from; refresh / Retry / auto-refresh only apply to the site's CSV
  const [source, setSource] = useState<DataSource>(SITE)
  const sourceRef = useRef<DataSource>(SITE)
  // A local file is being read / parsed
  const [opening, setOpening] = useState(false)
  // The followed local file on disk and its modification time when last read
  const handleRef = useRef<FileSystemFileHandle | null>(null)
  const lastModifiedRef = useRef<number | null>(null)
  // The in-flight request's controller. A response is stale once this no longer points at
  // its own controller (superseded by refetch, or nulled on unmount) — replaces a separate
  // request-id counter, and StrictMode-safe since each effect run gets its own.
  const controllerRef = useRef<AbortController | null>(null)
  // Guards a retained `refetch` called after unmount — it would otherwise install a fresh
  // (non-stale) controller and set state on an unmounted component
  const mountedRef = useRef(false)
  // The running background refresh (stale when replaced / nulled); a second refresh while one runs
  // gets the same promise
  const refreshRef = useRef<{ controller: AbortController; promise: Promise<boolean> } | null>(null)
  // The text behind the current data: an unchanged CSV on refresh keeps the same `data` array, so no
  // data-keyed memo (derives, search index, suggestions) recomputes
  const lastTextRef = useRef<string | null>(null)
  // Validators of the current text (recorded only once it parsed) — a refresh sends them back
  const validatorsRef = useRef<Validators | null>(null)
  // Bumped whenever the user picks a source (open a file, back to the site's data): a boot or
  // site load started under an older generation must not publish over that choice
  const generationRef = useRef(0)
  // Bumped when an openFile starts: a slower, older open must not publish over a newer one
  const openSeqRef = useRef(0)
  // Every write / delete of the remembered local file runs in order, so "Use the site's data"
  // right after opening a file can't be undone by the file's put landing after the delete
  const localQueueRef = useRef<Promise<unknown>>(Promise.resolve())
  const queueLocal = useCallback(<T,>(op: () => Promise<T>): Promise<T> => {
    const next = localQueueRef.current.then(op, op)
    localQueueRef.current = next.catch(() => undefined)
    return next
  }, [])

  const changeSource = useCallback((next: DataSource) => {
    sourceRef.current = next
    setSource(next)
  }, [])

  // Abort the site CSV's full load and background refresh (their late answers become stale)
  const cancelSiteLoads = useCallback(() => {
    controllerRef.current?.abort()
    controllerRef.current = null
    refreshRef.current?.controller.abort()
    refreshRef.current = null
  }, [])

  // The text behind the current data is gone (failed load / another source): nothing to compare or revalidate
  const forgetText = useCallback(() => {
    lastTextRef.current = null
    validatorsRef.current = null
  }, [])

  // The server confirmed the current text (a 200 or a 304): no longer "saved data", and the saved
  // copy is rewritten with the new confirmation time (fire-and-forget)
  const confirmed = useCallback((text: string, validators: Validators, at: number) => {
    fromCacheRef.current = false
    setRevalidateFailed(false)
    void writeCachedCsv(CSV_URL, { text, savedAt: at, ...validators })
  }, [])

  // Publish parsed data (data, warnings and loadedAt together); `parsed` null = the text is unchanged
  // (same data array). Only the server's file is written to the saved copy.
  const publish = useCallback((text: string, parsed: ParseResult | null, validators: Validators, origin: Origin, at: number) => {
    if (parsed) {
      parsed.warnings.forEach(w => console.warn(w.message))
      lastTextRef.current = text
      setData(parsed.rows)
      setWarnings(parsed.warnings)
    }
    validatorsRef.current = validators
    setLoadedAt(at)
    if (origin === 'network') {
      confirmed(text, validators, at)
    } else {
      fromCacheRef.current = origin === 'cache'
      setRevalidateFailed(false)
    }
  }, [confirmed])

  // Parse (off the main thread for big files) + publish. A parse error throws before anything is
  // recorded, so a broken file is never remembered as "the current text" or "loaded". Resolves false
  // when the result arrived for a superseded load.
  const apply = useCallback(async (text: string, validators: Validators, origin: Origin, at: number, isStale: () => boolean) => {
    let parsed: ParseResult | null = null
    if (text !== lastTextRef.current) {
      try {
        parsed = await parseCsvAsync(text)
      } catch (err) {
        throw new ParseStageError(errorMessage(err))
      }
    }
    if (isStale()) return false
    publish(text, parsed, validators, origin, at)
    return true
  }, [publish])

  // Full load of the site's CSV (the error screen's Retry): loading → data, or no data + error
  const fetchData = useCallback(() => {
    if (!mountedRef.current) return
    // A local file / demo data has no server copy to reload
    if (sourceRef.current.kind !== 'site') return
    // A full (re)load supersedes the previous one and a background refresh
    cancelSiteLoads()
    const controller = new AbortController()
    controllerRef.current = controller
    const isStale = () => controllerRef.current !== controller

    setLoading(true)
    setError(null)
    setWarnings([]) // [] unless ready

    let timedOut = false
    const timeoutId = setTimeout(() => { timedOut = true; controller.abort() }, FETCH_TIMEOUT_MS)

    // Unconditional: the full load must produce data (a 304 here would be a broken server)
    fetchCsv(controller.signal)
      .then(async res => {
        // The timeout covers the download only — a slow parse is not "the server didn't respond"
        clearTimeout(timeoutId)
        if (isStale()) return
        if (res.kind === 'not-modified') throw new Error('Unexpected 304 Not Modified')
        if (await apply(res.text, res.validators, 'network', Date.now(), isStale)) setLoading(false)
      })
      .catch(err => {
        if (isStale()) return
        // One contract for every page: on error there is no data (no stale rows from a prior load)
        forgetText()
        setData([])
        setWarnings([])
        setError(
          timedOut ? { kind: 'timeout', message: `No response within ${FETCH_TIMEOUT_MS / 1000}s` }
            : err instanceof HttpError ? { kind: 'http', status: err.status, message: err.message }
              : err instanceof ParseStageError ? { kind: 'parse', message: err.message }
                : { kind: 'network', message: errorMessage(err) })
        setLoading(false)
      })
      .finally(() => clearTimeout(timeoutId))
  }, [apply, cancelSiteLoads, forgetText])

  // Background reload (header Refresh data): unlike refetch it never touches loading / error / data
  // until it succeeds — the page stays as it is, a failure keeps the current data (resolves false).
  // Resolves true once the new data, warnings and loadedAt are in. `no-store`: past the HTTP cache,
  // with our own validators — "not modified" only moves loadedAt (same data, nothing parsed).
  // Only for the site's CSV (false at once for a local file / demo data).
  const refresh = useCallback((): Promise<boolean> => {
    if (!mountedRef.current || sourceRef.current.kind !== 'site') return Promise.resolve(false)
    if (refreshRef.current) return refreshRef.current.promise
    const controller = new AbortController()
    const isStale = () => refreshRef.current?.controller !== controller || !mountedRef.current
    const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
    setRefreshing(true)

    const promise = fetchCsv(controller.signal, { cache: 'no-store', headers: conditionalHeaders(validatorsRef.current) })
      .then(async res => {
        clearTimeout(timeoutId) // download done; the parse isn't timed
        if (isStale()) return false
        if (res.kind === 'not-modified') {
          // Only meaningful for data we hold
          if (lastTextRef.current === null || !validatorsRef.current) return false
          publish(lastTextRef.current, null, validatorsRef.current, 'network', Date.now())
          return true
        }
        return apply(res.text, res.validators, 'network', Date.now(), isStale)
      })
      .catch(() => false)
      .then(ok => {
        // Still showing the unconfirmed saved copy → say it may be out of date
        if (!ok && !isStale() && fromCacheRef.current) setRevalidateFailed(true)
        return ok
      })
      .finally(() => {
        clearTimeout(timeoutId)
        if (refreshRef.current?.controller === controller) refreshRef.current = null
        if (mountedRef.current) setRefreshing(false)
      })
    refreshRef.current = { controller, promise }
    return promise
  }, [apply, publish])

  // The site's CSV: the saved copy first (instant paint, then a background check), else the full
  // load. A saved copy that no longer parses is deleted and the normal load runs.
  // `saved` lets boot start this read together with the local-file read.
  const startSite = useCallback(async (isActive: () => boolean, saved = readCachedCsv(CSV_URL)) => {
    const entry = await saved
    if (!isActive()) return
    if (entry) {
      try {
        const validators = { etag: entry.etag, lastModified: entry.lastModified }
        if (await apply(entry.text, validators, 'cache', entry.savedAt, () => !isActive())) {
          setLoading(false)
          void refresh()
        }
        return
      } catch {
        void deleteCachedCsv(CSV_URL)
      }
    }
    if (isActive()) fetchData()
  }, [apply, refresh, fetchData])

  // Boot: demo data (dev, `?data=demo`) → a remembered local file → the site's CSV
  useEffect(() => {
    mountedRef.current = true
    let active = true
    // Superseded on unmount, and once the user opens a file / switches source during boot
    const generation = generationRef.current
    const isActive = () => active && generationRef.current === generation
    const boot = async () => {
      if (demoRequested()) {
        const { DEMO_CSV } = await import('../demo/demoCsv')
        if (!isActive()) return
        changeSource({ kind: 'demo' })
        if (await apply(DEMO_CSV, NO_VALIDATORS, 'demo', Date.now(), () => !isActive())) setLoading(false)
        return
      }
      // Both IndexedDB reads at once; the saved site copy is used only without a local file
      const saved = readCachedCsv(CSV_URL)
      const local = await readLocalSource()
      if (!isActive()) return
      if (local) {
        try {
          if (await apply(local.text, NO_VALIDATORS, 'local', local.openedAt, () => !isActive())) {
            handleRef.current = local.handle ?? null
            lastModifiedRef.current = local.lastModified ?? null
            // Read access to a remembered handle usually has to be granted again after a reload
            let follow: LocalFollow = 'none'
            if (local.handle) {
              const state = await local.handle.queryPermission?.({ mode: 'read' }).catch(() => 'prompt' as const)
              follow = state === 'granted' || state === undefined ? 'active' : 'needs-permission'
            }
            if (!isActive()) return
            changeSource({ kind: 'local', name: local.name, size: local.size, openedAt: local.openedAt, follow })
            setLoading(false)
          }
          return
        } catch {
          // No longer readable (e.g. the parser got stricter): forget it, use the site's data
          void queueLocal(deleteLocalSource)
        }
      }
      await startSite(isActive, saved)
    }
    void boot()
    return () => {
      active = false
      mountedRef.current = false
      cancelSiteLoads()
    }
  }, [apply, changeSource, startSite, cancelSiteLoads, queueLocal])

  // Open a CSV from disk: read in the browser only, same parser + warnings. On success the data is
  // replaced in place (status ready, no skeleton) and the file is remembered; any failure leaves the
  // current data and source untouched.
  const openFile = useCallback(async (file: File, handle?: FileSystemFileHandle): Promise<OpenFileResult> => {
    const fail = (reason: string): OpenFileResult => ({ ok: false, name: file.name, reason })
    if (!mountedRef.current) return fail('the dashboard is closed')
    if (file.size > MAX_LOCAL_CSV_BYTES) return fail('it is larger than 20 MB')
    if (!isCsvFile(file)) return fail('it is not a CSV file')
    // The user may switch source or open another file while this one is read / parsed
    const startGeneration = generationRef.current
    const seq = ++openSeqRef.current
    const superseded = () => generationRef.current !== startGeneration || openSeqRef.current !== seq
    setOpening(true)
    try {
      const text = await file.text()
      let parsed: ParseResult
      try {
        parsed = await parseCsvAsync(text)
      } catch (err) {
        return fail(errorMessage(err))
      }
      if (!mountedRef.current) return fail('the dashboard is closed')
      if (superseded()) return fail('another data source was chosen meanwhile')
      // Supersede any boot / load / refresh of the site's CSV, so a late answer can't replace the file
      const generation = ++generationRef.current
      cancelSiteLoads()
      const openedAt = Date.now()
      publish(text, parsed, NO_VALIDATORS, 'local', openedAt)
      setError(null)
      setLoading(false)
      handleRef.current = handle ?? null
      lastModifiedRef.current = file.lastModified
      const next: DataSource = { kind: 'local', name: file.name, size: file.size, openedAt, follow: handle ? 'active' : 'none' }
      changeSource(next)
      const entry = { name: file.name, size: file.size, openedAt, text, lastModified: file.lastModified }
      // A handle that can't be stored (some private modes) still works for this visit
      // Skipped once another source was chosen (its own write / delete is queued after this one)
      const remembered = await queueLocal(async () => {
        if (generationRef.current !== generation) return false
        return (handle && await writeLocalSource({ ...entry, handle })) || await writeLocalSource(entry)
      })
      return { ok: true, name: file.name, shows: parsed.rows.length, remembered }
    } catch (err) {
      return fail(errorMessage(err))
    } finally {
      if (mountedRef.current) setOpening(false)
    }
  }, [publish, changeSource, cancelSiteLoads, queueLocal])

  // Back to the site's CSV: forget the local file, then load as at boot (saved copy or full load)
  const switchToSiteData = useCallback(() => {
    if (!mountedRef.current || sourceRef.current.kind === 'site') return
    handleRef.current = null
    lastModifiedRef.current = null
    void queueLocal(deleteLocalSource)
    changeSource(SITE)
    forgetText()
    setWarnings([]) // the local file's skipped rows aren't this data's
    setError(null)
    setLoading(true)
    const generation = ++generationRef.current
    void startSite(() => mountedRef.current && generationRef.current === generation)
  }, [changeSource, startSite, forgetText, queueLocal])

  // Re-read the followed file when it changed on disk (by modification time) — the same rules as
  // opening it. No permission (e.g. after a reload) → 'needs-permission' until reconnect().
  const refreshLocal = useCallback(async (): Promise<LocalRefreshResult> => {
    const src = sourceRef.current
    const handle = handleRef.current
    if (!mountedRef.current || src.kind !== 'local' || src.follow !== 'active' || !handle) return { kind: 'skipped' }
    // The user may switch source (or open another file) while we wait — then this check is moot
    const superseded = () => !mountedRef.current || sourceRef.current !== src
    const state = await handle.queryPermission?.({ mode: 'read' }).catch(() => 'prompt' as const)
    if (superseded()) return { kind: 'skipped' }
    if (state !== undefined && state !== 'granted') {
      changeSource({ ...src, follow: 'needs-permission' })
      return { kind: 'skipped' }
    }
    let file: File
    try {
      file = await handle.getFile()
    } catch {
      if (superseded()) return { kind: 'skipped' }
      // Moved / deleted / renamed: keep the copy, stop following
      changeSource({ ...src, follow: 'none' })
      return { kind: 'unavailable', reason: 'it was moved or deleted' }
    }
    if (superseded()) return { kind: 'skipped' }
    if (file.lastModified === lastModifiedRef.current) return { kind: 'unchanged' }
    return { kind: 'opened', result: await openFile(file, handle) }
  }, [changeSource, openFile])

  const reconnect = useCallback(async (): Promise<LocalRefreshResult> => {
    const src = sourceRef.current
    const handle = handleRef.current
    if (src.kind !== 'local' || !handle) return { kind: 'skipped' }
    const state = await handle.requestPermission?.({ mode: 'read' }).catch(() => 'denied' as const)
    if (!mountedRef.current || sourceRef.current !== src) return { kind: 'skipped' }
    if (state !== undefined && state !== 'granted') return { kind: 'unavailable', reason: 'permission was not granted' }
    changeSource({ ...src, follow: 'active' })
    return refreshLocal()
  }, [changeSource, refreshLocal])

  // Stable identity across re-renders (TvDataProvider splits it into the data and meta contexts,
  // memoized on their own fields). Loading wins over a stale error (a Retry in flight); data only once loaded without error.
  return useMemo((): TvDataState => {
    const common = {
      warnings, refetch: fetchData, refresh, refreshing, loadedAt, revalidateFailed,
      source, opening, openFile, switchToSiteData, refreshLocal, reconnect,
    }
    if (loading) return { ...common, status: 'loading' }
    if (error) return { ...common, status: 'error', error }
    return { ...common, status: 'ready', data }
  }, [data, loading, error, warnings, fetchData, refresh, refreshing, loadedAt, revalidateFailed, source, opening, openFile, switchToSiteData, refreshLocal, reconnect])
}
