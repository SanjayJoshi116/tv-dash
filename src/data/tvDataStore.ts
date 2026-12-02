// The TV data as a small external store (subscribe / getSnapshot) instead of React state: the source
// switching (saved copy → site CSV, a remembered / opened local file, the dev demo set, followed file
// handles) and the published state live here, outside any component. The app's store is created and
// started in main.tsx before React renders (the CSV / IndexedDB reads begin at once, and StrictMode's
// double effects can't restart the boot); components read it through TvDataProvider. The site CSV's
// fetch lifecycle is a CSV resource (utils/csvResource.ts).
import type { TvSeries } from '../types/series'
import type { CsvWarning } from '../utils/parseSeriesCsv'
import { parseCsvAsync, type ParseResult } from '../utils/parseCsvAsync'
import { CSV_URL } from '../constants/paths'
import type { TvDataError } from '../utils/dataError'
import type { DataSource, LocalFollow, LocalRefreshResult, OpenFileResult, OpenProgress, TvDataState } from '../context/useTvDataContext'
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
import { fetchTimer, markDataShown, recordLoad, timedParse, type FetchTiming, type LoadOrigin, type LoadTiming } from '../utils/loadTiming'
import { NO_VALIDATORS, type Validators } from '../utils/csvFetch'
import { createCsvResource } from '../utils/csvResource'
import { reuseRows } from '../utils/reuseRows'

// A local file bigger than this is refused before it's read
export const MAX_LOCAL_CSV_BYTES = 20 * 1024 * 1024

const SITE: DataSource = { kind: 'site' }

// Dev builds only: `?data=demo` shows the bundled synthetic dataset for the visit (never saved)
const demoRequested = () => import.meta.env.DEV && new URLSearchParams(window.location.search).get('data') === 'demo'

type Origin = LoadOrigin

export interface TvDataStore {
  subscribe: (listener: () => void) => () => void
  // The current state — the same object until something changes (useSyncExternalStore)
  getSnapshot: () => TvDataState
  // Boot (demo → remembered local file → site CSV); idempotent while running
  start: () => void
  // Like an unmount: running loads become stale and every action does nothing until start() boots
  // again (a component-owned store under StrictMode's simulated unmount + remount)
  stop: () => void
  // Stop for good (tests)
  dispose: () => void
}

// The published fields (everything in TvDataState that isn't an action)
interface Fields {
  data: TvSeries[]
  loading: boolean
  error: TvDataError | null
  // Skipped-row warnings from the last successful parse — surfaced as a banner by AppLayout
  warnings: CsvWarning[]
  // When the current data was loaded (ms since epoch) — the header's "Loaded 2 min ago"
  loadedAt: number | null
  // A background refresh is running (the header's spinning Refresh button)
  refreshing: boolean
  // The last published load's fetch / parse durations (load-timing; dev tooltip)
  loadTiming: LoadTiming | null
  // The background check after an instant start from the saved copy failed (StaleDataNotice)
  revalidateFailed: boolean
  // Where the data comes from; refresh / Retry / auto-refresh only apply to the site's CSV
  source: DataSource
  // A local file is being read / parsed
  opening: boolean
  // How far a big local file's background parse has got (null otherwise)
  openProgress: OpenProgress | null
}

export function createTvDataStore(): TvDataStore {
  let fields: Fields = {
    data: [], loading: true, error: null, warnings: [], loadedAt: null, refreshing: false,
    loadTiming: null, revalidateFailed: false, source: SITE, opening: false, openProgress: null,
  }
  const listeners = new Set<() => void>()
  // Running (between start and stop) — actions are no-ops otherwise, like an unmounted hook
  let active = false
  let disposed = false
  // Bumped by every start(): a boot from an earlier run (before a stop) must not publish
  let run = 0
  // The data on screen is the saved copy from a previous visit, not yet confirmed by the server
  // (internal — only decides whether a failed check sets revalidateFailed)
  let fromCache = false
  // The followed local file on disk and its modification time when last read
  let handle: FileSystemFileHandle | null = null
  let lastModified: number | null = null
  // Bumped whenever the user picks a source (open a file, back to the site's data): a boot or site
  // load started under an older generation must not publish over that choice
  let generation = 0
  // Bumped when an openFile starts: a slower, older open must not publish over a newer one
  let openSeq = 0
  // Every write / delete of the remembered local file runs in order, so "Use the site's data" right
  // after opening a file can't be undone by the file's put landing after the delete
  let localQueue: Promise<unknown> = Promise.resolve()
  const queueLocal = <T,>(op: () => Promise<T>): Promise<T> => {
    const next = localQueue.then(op, op)
    localQueue = next.catch(() => undefined)
    return next
  }

  const set = (patch: Partial<Fields>) => {
    if (disposed) return
    let changed = false
    for (const key of Object.keys(patch) as (keyof Fields)[]) {
      if (!Object.is(fields[key], patch[key])) { changed = true; break }
    }
    if (!changed) return
    fields = { ...fields, ...patch }
    snapshot = null
    listeners.forEach(l => l())
  }

  // Publish parsed data (data, warnings and loadedAt together); `parsed` null = the text is unchanged
  // (same data array). Rows equal to the current ones keep their objects (reuseRows), so per-show
  // consumers skip unchanged shows. Only the server's file is written to the saved copy. `timing`: how
  // long the text and the parse took — recorded only here, so failed / superseded loads record nothing.
  const publish = (
    text: string, parsed: ParseResult | null, validators: Validators, origin: Origin, at: number,
    timing?: { fetch: FetchTiming; parseMs: number | null; worker: boolean },
  ) => {
    // Any successful publish clears "may be out of date"
    const patch: Partial<Fields> = { loadedAt: at, revalidateFailed: false }
    if (timing) {
      const t: LoadTiming = { origin, fetchMs: timing.fetch.ms, parseMs: timing.parseMs, worker: timing.worker }
      recordLoad(t, timing.fetch.start, text.length)
      patch.loadTiming = t
    }
    markDataShown()
    if (parsed) {
      parsed.warnings.forEach(w => console.warn(w.message))
      patch.data = reuseRows(fields.data, parsed.rows)
      patch.warnings = parsed.warnings
    }
    // Unconfirmed while showing the saved copy (only then does a failed check flag it)
    fromCache = origin === 'cache'
    set(patch)
    // The server confirmed the text (a 200 or a 304): the saved copy is rewritten with the new
    // confirmation time (fire-and-forget)
    if (origin === 'network') void writeCachedCsv(CSV_URL, { text, savedAt: at, ...validators })
  }

  // The site's CSV: its fetch lifecycle (full load with retries, background refresh with validators,
  // staleness, the current text + validators) lives in the resource; the store only publishes
  const resource = createCsvResource<ParseResult>({
    url: CSV_URL,
    parse: (text, onStrategy) => parseCsvAsync(text, { onStrategy }),
    onLoaded: ({ via, text, parsed, validators, at, fetch, parseMs, worker }) => {
      publish(text, parsed, validators, 'network', at, { fetch, parseMs, worker })
      if (via === 'load') set({ loading: false })
    },
    // One contract for every page: on error there is no data (no stale rows from a prior load)
    onFailed: error => set({ data: [], warnings: [], error, loading: false }),
    // Still showing the unconfirmed saved copy → say it may be out of date
    onRefreshFailed: () => { if (fromCache) set({ revalidateFailed: true }) },
    onRefreshingChange: refreshing => set({ refreshing }),
  })

  const changeSource = (source: DataSource) => set({ source })

  // Parse (off the main thread for big files) + publish a text that isn't the site's live CSV: the
  // saved copy, a remembered local file, the demo set. A parse error throws before anything is
  // recorded. Resolves false when the result arrived for a superseded load.
  const apply = async (
    text: string, validators: Validators, origin: Exclude<Origin, 'network'>, at: number, isStale: () => boolean, fetch: FetchTiming,
  ) => {
    const { result: parsed, parseMs, worker } = await timedParse(onStrategy => parseCsvAsync(text, { onStrategy }))
    if (isStale()) return false
    publish(text, parsed, validators, origin, at, { fetch, parseMs, worker })
    return true
  }

  // Full load of the site's CSV (the error screen's Retry): loading → data, or no data + error
  const refetch = () => {
    if (!active) return
    // A local file / demo data has no server copy to reload
    if (fields.source.kind !== 'site') return
    set({ loading: true, error: null, warnings: [] }) // warnings: [] unless ready
    // Supersedes the previous load and a background refresh
    resource.load()
  }

  // Background reload (header Refresh data): never touches loading / error / data until it succeeds —
  // a failure keeps the current data (resolves false). Only for the site's CSV.
  const refresh = (): Promise<boolean> => {
    if (!active || fields.source.kind !== 'site') return Promise.resolve(false)
    return resource.refresh()
  }

  // The site's CSV: the saved copy first (instant paint, then a background check), else the full
  // load. A saved copy that no longer parses is deleted and the normal load runs.
  // `saved` lets boot start this read together with the local-file read.
  const startSite = async (isActive: () => boolean, saved = readCachedCsv(CSV_URL), savedRead = fetchTimer()) => {
    const entry = await saved
    const read = savedRead()
    if (!isActive()) return
    if (entry) {
      try {
        const validators = { etag: entry.etag, lastModified: entry.lastModified }
        if (await apply(entry.text, validators, 'cache', entry.savedAt, () => !isActive(), read)) {
          // The saved text is now the current one: the check below revalidates it (a 304 / the same
          // text keeps the data as it is)
          resource.seed(entry.text, validators)
          set({ loading: false })
          void refresh()
        }
        return
      } catch {
        void deleteCachedCsv(CSV_URL)
      }
    }
    if (isActive()) refetch()
  }

  // Boot: demo data (dev, `?data=demo`) → a remembered local file → the site's CSV
  const start = () => {
    if (active || disposed) return
    active = true
    // Superseded on stop (a later start is a new run), and once the user opens a file / switches
    // source during boot
    const bootRun = ++run
    const bootGeneration = generation
    const isActive = () => active && run === bootRun && generation === bootGeneration
    void (async () => {
      if (demoRequested()) {
        const imported = fetchTimer()
        const { DEMO_CSV } = await import('../demo/demoCsv')
        if (!isActive()) return
        changeSource({ kind: 'demo' })
        try {
          if (await apply(DEMO_CSV, NO_VALIDATORS, 'demo', Date.now(), () => !isActive(), imported())) set({ loading: false })
        } catch (err) {
          // The demo set no longer parses (e.g. a stricter parser): say so instead of loading forever
          if (isActive()) set({ data: [], warnings: [], error: { kind: 'parse', message: errorMessage(err) }, loading: false })
        }
        return
      }
      // Both IndexedDB reads at once; the saved site copy is used only without a local file
      const reads = fetchTimer()
      const saved = readCachedCsv(CSV_URL)
      const local = await readLocalSource()
      if (!isActive()) return
      if (local) {
        try {
          if (await apply(local.text, NO_VALIDATORS, 'local', local.openedAt, () => !isActive(), reads())) {
            handle = local.handle ?? null
            lastModified = local.lastModified ?? null
            // Read access to a remembered handle usually has to be granted again after a reload
            let follow: LocalFollow = 'none'
            if (local.handle) {
              const state = await local.handle.queryPermission?.({ mode: 'read' }).catch(() => 'prompt' as const)
              follow = state === 'granted' || state === undefined ? 'active' : 'needs-permission'
            }
            if (!isActive()) return
            changeSource({ kind: 'local', name: local.name, size: local.size, openedAt: local.openedAt, follow })
            set({ loading: false })
          }
          return
        } catch {
          // No longer readable (e.g. the parser got stricter): forget it, use the site's data
          void queueLocal(deleteLocalSource)
        }
      }
      await startSite(isActive, saved, reads)
    })()
  }

  // Open a CSV from disk: read in the browser only, same parser + warnings. On success the data is
  // replaced in place (status ready, no skeleton) and the file is remembered; any failure leaves the
  // current data and source untouched.
  const openFile = async (file: File, fileHandle?: FileSystemFileHandle): Promise<OpenFileResult> => {
    const fail = (reason: string): OpenFileResult => ({ ok: false, name: file.name, reason })
    const overtaken = (): OpenFileResult => ({ ok: false, name: file.name, superseded: true })
    if (!active) return overtaken()
    if (file.size > MAX_LOCAL_CSV_BYTES) return fail('it is larger than 20 MB')
    if (!isCsvFile(file)) return fail('it is not a CSV file')
    // The user may switch source or open another file while this one is read / parsed
    const startGeneration = generation
    const seq = ++openSeq
    const superseded = () => generation !== startGeneration || openSeq !== seq
    // The newest open owns `opening` / `openProgress`: an older, overtaken one never touches them
    const latest = () => openSeq === seq
    set({ opening: true, openProgress: null })
    try {
      const read = fetchTimer()
      const text = await file.text()
      const textTime = read()
      let timed: { result: ParseResult; parseMs: number; worker: boolean }
      try {
        timed = await timedParse(onStrategy => parseCsvAsync(text, {
          onStrategy,
          onProgress: percent => { if (active && latest()) set({ openProgress: { name: file.name, percent } }) },
        }))
      } catch (err) {
        return fail(errorMessage(err))
      }
      const { result: parsed, parseMs, worker } = timed
      if (!active || superseded()) return overtaken()
      // Supersede any boot / load / refresh of the site's CSV, so a late answer can't replace the file
      const openGeneration = ++generation
      resource.cancel()
      // The site's text isn't current any more (and needn't stay in memory while the file is in use)
      resource.forget()
      const openedAt = Date.now()
      publish(text, parsed, NO_VALIDATORS, 'local', openedAt, { fetch: textTime, parseMs, worker })
      set({ error: null, loading: false })
      handle = fileHandle ?? null
      lastModified = file.lastModified
      changeSource({ kind: 'local', name: file.name, size: file.size, openedAt, follow: fileHandle ? 'active' : 'none' })
      const entry = { name: file.name, size: file.size, openedAt, text, lastModified: file.lastModified }
      // A handle that can't be stored (some private modes) still works for this visit
      // Skipped once another source was chosen (its own write / delete is queued after this one)
      const remembered = await queueLocal(async () => {
        if (generation !== openGeneration) return false
        return (fileHandle && await writeLocalSource({ ...entry, handle: fileHandle })) || await writeLocalSource(entry)
      })
      return { ok: true, name: file.name, shows: parsed.rows.length, remembered }
    } catch (err) {
      return fail(errorMessage(err))
    } finally {
      // (stop() clears them itself; set() ignores a disposed store)
      if (latest()) set({ opening: false, openProgress: null })
    }
  }

  // Back to the site's CSV: forget the local file, then load as at boot (saved copy or full load)
  const switchToSiteData = () => {
    if (!active || fields.source.kind === 'site') return
    handle = null
    lastModified = null
    void queueLocal(deleteLocalSource)
    changeSource(SITE)
    resource.forget()
    // The local file's skipped rows aren't this data's
    set({ warnings: [], error: null, loading: true })
    const switchGeneration = ++generation
    // Also superseded by a stop() + start() (a new run boots on its own)
    const switchRun = run
    void startSite(() => active && run === switchRun && generation === switchGeneration)
  }

  // Re-read the followed file when it changed on disk (by modification time) — the same rules as
  // opening it. No permission (e.g. after a reload) → 'needs-permission' until reconnect().
  const refreshLocal = async (): Promise<LocalRefreshResult> => {
    const src = fields.source
    const h = handle
    if (!active || src.kind !== 'local' || src.follow !== 'active' || !h) return { kind: 'skipped' }
    // The user may switch source (or open another file) while we wait — then this check is moot
    const superseded = () => !active || fields.source !== src
    const state = await h.queryPermission?.({ mode: 'read' }).catch(() => 'prompt' as const)
    if (superseded()) return { kind: 'skipped' }
    if (state !== undefined && state !== 'granted') {
      changeSource({ ...src, follow: 'needs-permission' })
      return { kind: 'skipped' }
    }
    let file: File
    try {
      file = await h.getFile()
    } catch {
      if (superseded()) return { kind: 'skipped' }
      // Moved / deleted / renamed: keep the copy, stop following
      changeSource({ ...src, follow: 'none' })
      return { kind: 'unavailable', reason: 'it was moved or deleted' }
    }
    if (superseded()) return { kind: 'skipped' }
    if (file.lastModified === lastModified) return { kind: 'unchanged' }
    const result = await openFile(file, h)
    // Overtaken by the user's own choice meanwhile: this background re-read is moot
    return !result.ok && 'superseded' in result ? { kind: 'skipped' } : { kind: 'opened', result }
  }

  const reconnect = async (): Promise<LocalRefreshResult> => {
    const src = fields.source
    const h = handle
    if (src.kind !== 'local' || !h) return { kind: 'skipped' }
    const state = await h.requestPermission?.({ mode: 'read' }).catch(() => 'denied' as const)
    if (!active || fields.source !== src) return { kind: 'skipped' }
    if (state !== undefined && state !== 'granted') return { kind: 'unavailable', reason: 'permission was not granted' }
    changeSource({ ...src, follow: 'active' })
    return refreshLocal()
  }

  const stop = () => {
    active = false
    // The boot and the site loads in flight are superseded; an open in flight resolves as overtaken
    resource.cancel()
    // …and its "opening" state must not outlive it
    set({ opening: false, openProgress: null })
  }

  // The snapshot: rebuilt only after a change (stable identity in between). Loading wins over a stale
  // error (a Retry in flight); data only once loaded without error.
  const actions = { refetch, refresh, openFile, switchToSiteData, refreshLocal, reconnect }
  let snapshot: TvDataState | null = null
  const getSnapshot = (): TvDataState => {
    if (snapshot) return snapshot
    const { data, loading, error, warnings, loadedAt, refreshing, loadTiming, revalidateFailed, source, opening, openProgress } = fields
    const common = { warnings, refreshing, loadedAt, revalidateFailed, loadTiming, source, opening, openProgress, ...actions }
    snapshot = loading ? { ...common, status: 'loading' }
      : error ? { ...common, status: 'error', error }
        : { ...common, status: 'ready', data }
    return snapshot
  }

  return {
    subscribe: listener => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    getSnapshot,
    start,
    stop,
    dispose: () => {
      stop()
      disposed = true
      resource.dispose()
      listeners.clear()
    },
  }
}

// The app's store: one per page load, created on first use (main.tsx starts it before React renders)
let appStore: TvDataStore | null = null
export function getAppTvDataStore(): TvDataStore {
  appStore ??= createTvDataStore()
  return appStore
}
