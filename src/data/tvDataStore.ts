// The TV data as a small external store (subscribe / getSnapshot) instead of React state: the source
// switching (saved copy → site CSV, a remembered / opened local file, the dev demo set, followed file
// handles) and the published state live here, outside any component. The app's store is created and
// started in main.tsx before React renders (the CSV / IndexedDB reads begin at once, and StrictMode's
// double effects can't restart the boot); components read it through TvDataProvider. The site CSV's
// fetch lifecycle is a CSV resource (utils/csvResource.ts).
import type { TvSeries } from '../types/series'
import type { CsvWarning } from '../utils/parseSeriesCsv'
import { parseCsvAsync, type ParseResult } from '../utils/parseCsvAsync'
import { csvSize, type CsvInput } from '../utils/csvInput'
import { CSV_URL } from '../constants/paths'
import type { TvDataError } from '../utils/dataError'
import type { DataSource, LocalFollow, LocalRefreshResult, OpenFileResult, OpenProgress, TvDataState } from '../context/useTvDataContext'
import {
  confirmCachedCsv,
  deleteCachedCsv,
  deleteLocalSource,
  readBoot,
  readCachedCsv,
  writeCachedCsv,
  writeLocalSource,
  type SavedCsv,
} from '../utils/csvCache'
import { isCsvFile } from '../utils/dataSourceEvents'
import { errorMessage } from '../utils/errorMessage'
import { fetchTimer, markDataShown, now, recordLoad, timedParse, type FetchTiming, type LoadOrigin, type LoadTiming } from '../utils/loadTiming'
import { NO_VALIDATORS, type Validators } from '../utils/csvFetch'
import { createCsvResource } from '../utils/csvResource'
import { reuseRows } from '../utils/reuseRows'
import { anySignal } from '../utils/retry'

// A local file bigger than this is refused before it's read
export const MAX_LOCAL_CSV_BYTES = 20 * 1024 * 1024

const SITE: DataSource = { kind: 'site' }

// Dev builds only: `?data=demo` shows the bundled synthetic dataset for the visit (never saved)
const demoRequested = () => import.meta.env.DEV && new URLSearchParams(window.location.search).get('data') === 'demo'


export interface TvDataStore {
  subscribe: (listener: () => void) => () => void
  // The current state — the same object until something changes (useSyncExternalStore)
  getSnapshot: () => TvDataState
  // Boot (demo → remembered local file → site CSV); once — later calls do nothing
  start: () => void
  // Stop for good (tests): running loads become stale, an open in flight resolves as overtaken, and
  // every action does nothing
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
  // Lifecycle: actions do nothing before start() and after dispose()
  let started = false
  let disposed = false
  const running = () => started && !disposed
  // The data on screen is the saved copy from a previous visit, not yet confirmed by the server
  // (internal — only decides whether a failed check sets revalidateFailed)
  let fromCache = false
  // When the saved copy's text that the current site data comes from was written (read at boot, or
  // set once the last text write succeeded) — a confirmation of the same text refers to it instead of
  // rewriting it. Null while unknown / unstored: the next confirmation then writes the text whole.
  let savedTextAt: number | null = null
  // The newest text write started (only its outcome counts — an older one may land after it)
  let textWriteAt: number | null = null
  // The followed local file on disk and its modification time when last read
  let handle: FileSystemFileHandle | null = null
  let lastModified: number | null = null
  // The one staleness idiom: every async step captures the current epoch's signal and checks
  // `aborted` after each await. A source choice (a file published, back to the site's data) and
  // dispose() abort it and start a new epoch — so a boot, a site start, a re-read or a remembered-file
  // write begun under the old one never publishes over that choice.
  let epoch = new AbortController()
  // A source choice: the old epoch's work (and the site CSV's loads / refresh) is superseded
  const chooseSource = (): AbortSignal => {
    epoch.abort()
    epoch = new AbortController()
    resource.cancel()
    return epoch.signal
  }
  // The newest openFile's own controller (aborted by the next open: newer open wins). The newest open
  // also owns `opening` / `openProgress`.
  let openController: AbortController | null = null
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
  // consumers skip unchanged shows. Only the server's file (always a string) is written to the saved
  // copy; a local file arrives as its Blob (never read into a string here). `timing`: how long the text
  // and the parse took — recorded only here, so failed / superseded loads record nothing.
  const publish = (
    input: CsvInput, parsed: ParseResult | null, validators: Validators, origin: LoadOrigin, at: number,
    timing?: { fetch: FetchTiming; parseMs: number | null; worker: boolean },
  ) => {
    // Any successful publish clears "may be out of date"
    const patch: Partial<Fields> = { loadedAt: at, revalidateFailed: false }
    if (timing) {
      const t: LoadTiming = { origin, fetchMs: timing.fetch.ms, parseMs: timing.parseMs, worker: timing.worker }
      recordLoad(t, timing.fetch.start, csvSize(input))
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
    // The server confirmed the text (a 200 or a 304), fire-and-forget: a new text is written whole;
    // the same text (a 304 / an unchanged 200) only gets a new confirmation record
    if (origin === 'network' && typeof input === 'string') {
      const text = input
      if (parsed || savedTextAt === null) {
        // Unknown until stored: a write that fails (quota, a reset in another tab…) leaves it null, so
        // a later confirmation rewrites the text instead of confirming one that isn't stored
        savedTextAt = null
        textWriteAt = at
        void writeCachedCsv(CSV_URL, { text, savedAt: at, ...validators }).then(ok => {
          if (ok && textWriteAt === at) savedTextAt = at
        })
      } else {
        void confirmCachedCsv(CSV_URL, { textSavedAt: savedTextAt, savedAt: at, ...validators })
      }
    }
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
  // The followed file's state changes; the source (and its epoch) stays the same
  const setFollow = (follow: LocalFollow) => {
    const current = fields.source
    if (current.kind === 'local' && current.follow !== follow) changeSource({ ...current, follow })
  }

  // Parse (off the main thread for big files) + publish a text that isn't the site's live CSV: the
  // saved copy, a remembered local file, the demo set. A parse error throws before anything is
  // recorded. Resolves false when the result arrived for a superseded load.
  const apply = async (
    input: CsvInput, validators: Validators, origin: Exclude<LoadOrigin, 'network'>, at: number, isStale: () => boolean, fetch: FetchTiming,
  ) => {
    const { result: parsed, parseMs, worker } = await timedParse(onStrategy => parseCsvAsync(input, { onStrategy }))
    if (isStale()) return false
    publish(input, parsed, validators, origin, at, { fetch, parseMs, worker })
    return true
  }

  // Full load of the site's CSV (the error screen's Retry): loading → data, or no data + error
  const refetch = () => {
    if (!running()) return
    // A local file / demo data has no server copy to reload
    if (fields.source.kind !== 'site') return
    set({ loading: true, error: null, warnings: [] }) // warnings: [] unless ready
    // Supersedes the previous load and a background refresh
    resource.load()
  }

  // Background reload (header Refresh data): never touches loading / error / data until it succeeds —
  // a failure keeps the current data (resolves false). Only for the site's CSV.
  const refresh = (): Promise<boolean> => {
    if (!running() || fields.source.kind !== 'site') return Promise.resolve(false)
    return resource.refresh()
  }

  // The site's CSV: the saved copy first (instant paint, then a background check), else the full
  // load. A saved copy that no longer parses is deleted and the normal load runs.
  // `saved` lets boot start this read together with the local-file read.
  const startSite = async (isActive: () => boolean, saved: Promise<SavedCsv | null> = readCachedCsv(CSV_URL), savedRead = fetchTimer()) => {
    const entry = await saved
    const read = savedRead()
    if (!isActive()) return
    if (entry) {
      savedTextAt = entry.textSavedAt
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
    if (started || disposed) return
    started = true
    // Superseded once the user opens a file / switches source during boot, and on dispose
    const signal = epoch.signal
    const isActive = () => !signal.aborted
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
      // One IndexedDB transaction: the remembered local file, and the saved site copy only without one
      const reads = fetchTimer()
      const boot = await readBoot(CSV_URL)
      const { local } = boot
      // A remembered record that can't be read back would fail every boot: forget it
      if (boot.localUnreadable) void queueLocal(deleteLocalSource)
      if (!isActive()) return
      if (local) {
        try {
          // A remembered Blob (v0.4.94) is read only where it's parsed; older entries hold the text
          const content = local.blob !== undefined ? local.blob : local.text
          if (await apply(content, NO_VALIDATORS, 'local', local.openedAt, () => !isActive(), reads())) {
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
      // (A remembered file that no longer parses: the site copy wasn't read with it — read it now)
      await startSite(isActive, local ? readCachedCsv(CSV_URL) : Promise.resolve(boot.site), reads)
    })()
  }

  // Open a CSV from disk: read in the browser only, same parser + warnings. On success the data is
  // replaced in place (status ready, no skeleton) and the file is remembered; any failure leaves the
  // current data and source untouched.
  const openFile = async (file: File, fileHandle?: FileSystemFileHandle): Promise<OpenFileResult> => {
    const fail = (reason: string): OpenFileResult => ({ status: 'failed', name: file.name, reason })
    const overtaken = (): OpenFileResult => ({ status: 'superseded', name: file.name })
    if (!running()) return overtaken()
    if (file.size > MAX_LOCAL_CSV_BYTES) return fail('it is larger than 20 MB')
    if (!isCsvFile(file)) return fail('it is not a CSV file')
    // The user may switch source (the epoch) or open another file (the next open aborts this one's
    // controller) while this one is read / parsed
    openController?.abort()
    const mine = new AbortController()
    openController = mine
    const linked = anySignal(epoch.signal, mine.signal)
    const superseded = () => linked.signal.aborted
    // The newest open owns `opening` / `openProgress`: a newer open (or dispose) aborts `mine`
    const latest = () => !mine.signal.aborted
    set({ opening: true, openProgress: null })
    try {
      // The File goes to the parser as is: read there (in the worker for a big file — no text copy of
      // it on the main thread), so the read time is part of the parse time (no separate fetch time)
      const textTime: FetchTiming = { start: now(), ms: 0 }
      let timed: { result: ParseResult; parseMs: number; worker: boolean }
      try {
        timed = await timedParse(onStrategy => parseCsvAsync(file, {
          onStrategy,
          onProgress: percent => { if (latest()) set({ openProgress: { name: file.name, percent } }) },
        }))
      } catch (err) {
        return fail(errorMessage(err))
      }
      const { result: parsed, parseMs, worker } = timed
      if (superseded()) return overtaken()
      // A source choice: supersedes any boot / load / refresh of the site's CSV, so a late answer
      // can't replace the file
      const chosen = chooseSource()
      // The site's text isn't current any more (and needn't stay in memory while the file is in use)
      resource.forget()
      const openedAt = Date.now()
      publish(file, parsed, NO_VALIDATORS, 'local', openedAt, { fetch: textTime, parseMs, worker })
      set({ error: null, loading: false })
      handle = fileHandle ?? null
      lastModified = file.lastModified
      changeSource({ kind: 'local', name: file.name, size: file.size, openedAt, follow: fileHandle ? 'active' : 'none' })
      const base = { name: file.name, size: file.size, openedAt, lastModified: file.lastModified }
      // A handle that can't be stored (some private modes) still works for this visit
      const write = async (content: { blob: Blob } | { text: string }) =>
        (fileHandle && await writeLocalSource({ ...base, ...content, handle: fileHandle })) || await writeLocalSource({ ...base, ...content })
      // The File itself (a Blob — no string clone); where the browser can't store it, its text.
      // Skipped once another source was chosen (its own write / delete is queued after this one)
      const remembered = await queueLocal(async () => {
        if (chosen.aborted) return false
        if (await write({ blob: file })) return true
        const text = await file.text().catch(() => null)
        return text !== null && !chosen.aborted && await write({ text })
      })
      return { status: 'opened', name: file.name, shows: parsed.rows.length, remembered }
    } catch (err) {
      return fail(errorMessage(err))
    } finally {
      linked.dispose()
      // (dispose() clears them itself; set() ignores a disposed store)
      if (latest()) {
        openController = null
        set({ opening: false, openProgress: null })
      }
    }
  }

  // Back to the site's CSV: forget the local file, then load as at boot (saved copy or full load)
  const switchToSiteData = () => {
    if (!running() || fields.source.kind === 'site') return
    const signal = chooseSource()
    handle = null
    lastModified = null
    void queueLocal(deleteLocalSource)
    changeSource(SITE)
    resource.forget()
    // The local file's skipped rows aren't this data's
    set({ warnings: [], error: null, loading: true })
    void startSite(() => !signal.aborted)
  }

  // Re-read the followed file when it changed on disk (by modification time) — the same rules as
  // opening it. No permission (e.g. after a reload) → 'needs-permission' until reconnect().
  const refreshLocal = async (): Promise<LocalRefreshResult> => {
    const src = fields.source
    const h = handle
    if (!running() || src.kind !== 'local' || src.follow !== 'active' || !h) return { kind: 'skipped' }
    // The user may switch source (or open another file) while we wait — then this check is moot.
    // (A `follow` change of the same file — e.g. reconnect() — is not a source choice.)
    const signal = epoch.signal
    const superseded = () => signal.aborted
    const state = await h.queryPermission?.({ mode: 'read' }).catch(() => 'prompt' as const)
    if (superseded()) return { kind: 'skipped' }
    if (state !== undefined && state !== 'granted') {
      setFollow('needs-permission')
      return { kind: 'skipped' }
    }
    let file: File
    try {
      file = await h.getFile()
    } catch {
      if (superseded()) return { kind: 'skipped' }
      // Moved / deleted / renamed: keep the copy, stop following
      setFollow('none')
      return { kind: 'unavailable', reason: 'it was moved or deleted' }
    }
    if (superseded()) return { kind: 'skipped' }
    if (file.lastModified === lastModified) return { kind: 'unchanged' }
    const result = await openFile(file, h)
    // Overtaken by the user's own choice meanwhile: this background re-read is moot
    return result.status === 'superseded' ? { kind: 'skipped' } : { kind: 'opened', result }
  }

  const reconnect = async (): Promise<LocalRefreshResult> => {
    const src = fields.source
    const h = handle
    if (src.kind !== 'local' || !h) return { kind: 'skipped' }
    const signal = epoch.signal
    const state = await h.requestPermission?.({ mode: 'read' }).catch(() => 'denied' as const)
    if (signal.aborted) return { kind: 'skipped' }
    if (state !== undefined && state !== 'granted') return { kind: 'unavailable', reason: 'permission was not granted' }
    setFollow('active')
    return refreshLocal()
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
    dispose: () => {
      // The boot, the site loads and the re-reads in flight are superseded; an open in flight
      // resolves as overtaken…
      epoch.abort()
      openController?.abort()
      // …and its "opening" state must not outlive it
      set({ opening: false, openProgress: null })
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
