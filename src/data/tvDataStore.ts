// The TV data as a small external store (subscribe / getSnapshot) instead of React state: the source
// switching (saved copy → site CSV, a remembered / opened local file, the dev demo set, followed file
// handles) and the published state live here, outside any component. The app's store is created and
// started in main.tsx before React renders (the CSV / IndexedDB reads begin at once, and StrictMode's
// double effects can't restart the boot); components read it through TvDataProvider. The site CSV's
// fetch lifecycle is a CSV resource (utils/csvResource.ts); the local-file source is localSource.ts and
// the boot an ordered list of sources (bootSources.ts), both driven through one internal context
// (storeContext.ts).
import { parseCsvAsync, type ParseResult } from '../utils/parseCsvAsync'
import { csvSize, type CsvInput } from '../utils/csvInput'
import { CSV_URL } from '../constants/paths'
import type { TvDataState, TvMetaValue } from '../context/useTvDataContext'
import {
  confirmCachedCsv,
  deleteCachedCsv,
  deleteLocalSource,
  readCachedCsv,
  readLocalSource,
  writeCachedCsv,
  type SavedCsv,
} from '../utils/csvCache'
import {
  fetchTimer,
  markDataShown,
  recordLoad,
  type FetchTiming,
  type LoadOrigin,
  type LoadTiming,
  type Timed,
} from '../utils/loadTiming'
import type { Validators } from '../utils/csvFetch'
import { createCsvResource, type CsvLoaded } from '../utils/csvResource'
import { holdReason } from '../utils/shrinkGuard'
import { CSV_FILE } from '../constants/csvFile'
import { isEmptyChange, noChange, reuseRows, type LoadChange } from '../utils/reuseRows'
import { openDataChannel, type DataChannel, type DataMessage } from '../utils/dataChannel'
import {
  parseTimed,
  SITE,
  sizeOf,
  type Fields,
  type Held,
  type PublishTiming,
  type StoreContext,
} from './storeContext'
import { createLocalSource, type LocalSource } from './localSource'
import { BOOT_SOURCES, type BootContext } from './bootSources'

// A local file bigger than this is refused before it's read
export { MAX_LOCAL_CSV_BYTES } from './localSource'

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

// What createTvDataStore() returns — tests only (the app gets its store from getAppTvDataStore(),
// typed TvDataStore; importing createTvDataStore outside tests is lint-fenced, see eslint.config.js)
export interface TestableTvDataStore extends TvDataStore {
  // Resolves once every step the store started and nobody awaits has settled — the boot, a switch
  // back's site start, the remembered-file writes / deletes, the saved-copy writes. (The site CSV's
  // fetches are the resource's: await refresh() / a snapshot change for those.) Never rejects.
  whenIdle: () => Promise<void>
}

// The published fields that are part of the meta value (useTvMeta). A Record, so a field added to both
// Fields and TvMetaValue must be listed here (else the build fails) — a change to one of these, and
// only to these, replaces the meta object.
const META_FIELD: Record<keyof Fields & keyof TvMetaValue, true> = {
  warnings: true,
  refreshing: true,
  loadedAt: true,
  revalidateFailed: true,
  loadTiming: true,
  source: true,
  opening: true,
  lastChange: true,
  sinceVisit: true,
  pendingReplace: true,
  sourceOffer: true,
}
type MetaField = keyof typeof META_FIELD
const META_LIST = Object.keys(META_FIELD) as MetaField[]
const META_KEYS: ReadonlySet<string> = new Set(META_LIST)

export function createTvDataStore(): TestableTvDataStore {
  let fields: Fields = {
    data: [],
    loading: true,
    error: null,
    warnings: [],
    loadedAt: null,
    refreshing: false,
    loadTiming: null,
    revalidateFailed: false,
    source: SITE,
    opening: false,
    openProgress: null,
    lastChange: null,
    sinceVisit: null,
    pendingReplace: null,
    sourceOffer: null,
  }
  const listeners = new Set<() => void>()
  // Lifecycle on the epoch: aborted before start() and after dispose(), live in between — so actions
  // ask only running(). `disposed` tells the two aborted states apart, for start() (no boot after
  // dispose) and set() (no notify after dispose).
  let disposed = false
  // The data on screen is the saved copy from a previous visit, not yet confirmed by the server
  // (internal — only decides whether a failed check sets revalidateFailed)
  let fromCache = false
  // The next publish replaces the data with another source's (a file opened, back to the site's
  // data): it is no change of the data on screen (lastChange / sinceVisit cleared)
  let nextIsReplacement = false
  // The shrink guard: the held reload, and the site's text the user declined this visit — not asked
  // about again (the followed file's declined modification time is localSource's)
  let held: Held | null = null
  let rejectedText: string | null = null
  // When the saved copy's text that the current site data comes from was written (read at boot, or
  // set once the last text write succeeded) — a confirmation of the same text refers to it instead of
  // rewriting it. Null while unknown / unstored: the next confirmation then writes the text whole.
  let savedTextAt: number | null = null
  // The newest text write started (only its outcome counts — an older one may land after it)
  let textWriteAt: number | null = null
  // The local-file source (localSource.ts): created below, once the context exists (set() calls it,
  // and the context it's built from holds set — so it can't be a const declared here)
  // eslint-disable-next-line prefer-const
  let local: LocalSource
  // The other tabs (utils/dataChannel.ts): opened by start(), closed by dispose()
  let channel: DataChannel | null = null
  const announce = (message: DataMessage) => channel?.post(message)
  // The one staleness idiom: every async step captures the current epoch's signal and checks
  // `aborted` after each await. A source choice (a file published, back to the site's data) and
  // dispose() abort it and start a new epoch — so a boot, a site start, a re-read or a remembered-file
  // write begun under the old one never publishes over that choice. Created aborted: start() makes
  // the first live one; dispose() aborts it for good.
  let epoch = new AbortController()
  epoch.abort()
  const running = () => !epoch.signal.aborted
  // A source choice: the old epoch's work (and the site CSV's loads / refresh) is superseded
  const chooseSource = (): AbortSignal => {
    epoch.abort()
    epoch = new AbortController()
    resource.cancel()
    // A held reload belongs to the old source
    dropHeld()
    rejectedText = null
    local.resetRejected()
    return epoch.signal
  }
  // Every write / delete of the remembered local file runs in order, so "Use the site's data" right
  // after opening a file can't be undone by the file's put landing after the delete
  // Work started without a caller awaiting it (whenIdle waits for it)
  const pending = new Set<Promise<unknown>>()
  const track = <T>(p: Promise<T>): Promise<T> => {
    pending.add(p)
    const done = () => {
      pending.delete(p)
    }
    p.then(done, done)
    return p
  }
  let localQueue: Promise<unknown> = Promise.resolve()
  const queueLocal = <T>(op: () => Promise<T>): Promise<T> => {
    const next = localQueue.then(op, op)
    localQueue = next.catch(() => undefined)
    return track(next)
  }

  const set = (patch: Partial<Fields>) => {
    if (disposed) return
    let changed = false
    let metaChanged = false
    for (const key of Object.keys(patch) as (keyof Fields)[]) {
      if (Object.is(fields[key], patch[key])) continue
      changed = true
      if (META_KEYS.has(key)) {
        metaChanged = true
        break
      }
    }
    if (!changed) return
    fields = { ...fields, ...patch }
    if (patch.source !== undefined) {
      // Not the site's data any more (a file published — also boot's remembered one, which is no
      // chooseSource() —, the demo set): a site load / refresh still running is moot
      if (patch.source.kind !== 'site') resource.cancel()
      local.syncObserver()
    }
    snapshot = null
    if (metaChanged) meta = null
    listeners.forEach((l) => l())
  }

  // The shrink guard: hold `h` (and ask) when its data would shrink the library on screen too much
  const holdIfShrinks = (h: Held, name: string, parsed: ParseResult): boolean => {
    const current = sizeOf(fields.data, fields.warnings)
    const next = sizeOf(parsed.rows, parsed.warnings)
    const reason = holdReason(current, next)
    if (!reason) return false
    held = h
    set({ pendingReplace: { name, current, next, reason } })
    return true
  }
  const dropHeld = () => {
    held = null
    set({ pendingReplace: null })
  }

  // Publish parsed data (data, warnings and loadedAt together); `parsed` null = the text is unchanged
  // (same data array). Rows equal to the current ones keep their objects (reuseRows), so per-show
  // consumers skip unchanged shows. `extra` goes out in the same change (e.g. the new source), so
  // no listener ever sees the new data with the old source.
  const publish = (
    parsed: ParseResult | null,
    origin: LoadOrigin,
    at: number,
    timing: PublishTiming,
    extra: Partial<Fields> = {}
  ): LoadChange | null => {
    // Any successful publish clears "may be out of date"
    const t: LoadTiming = {
      origin,
      fetchMs: timing.fetch.ms,
      parseMs: timing.parseMs,
      worker: timing.worker,
    }
    recordLoad(t, timing.fetch.start, timing.bytes)
    const patch: Partial<Fields> = {
      ...extra,
      loadedAt: at,
      revalidateFailed: false,
      loadTiming: t,
    }
    markDataShown()
    // What this load changed against the data on screen (an unchanged text: nothing)
    let change: LoadChange | null = noChange()
    if (parsed) {
      parsed.warnings.forEach((w) => console.warn(w.message))
      const reused = reuseRows(fields.data, parsed.rows)
      patch.data = reused.rows
      patch.warnings = parsed.warnings
      change = reused.change
    }
    const replaced = nextIsReplacement
    nextIsReplacement = false
    if (replaced) change = null
    patch.lastChange = change && { change, origin, at }
    if (replaced) patch.sinceVisit = null
    // The server's data replacing the saved copy shown at start: "New since your last visit"
    else if (fromCache && origin === 'network' && change && !isEmptyChange(change))
      patch.sinceVisit = change
    // Unconfirmed while showing the saved copy (only then does a failed check flag it)
    fromCache = origin === 'cache'
    set(patch)
    return change
  }

  // The server confirmed its text (a 200 or a 304), fire-and-forget: a new text (`changed`) is written
  // whole; the same text (a 304 / an unchanged 200) only gets a new confirmation record. Only the
  // site's file is saved — a local file / the demo set never reach here.
  const saveSiteCopy = (text: string, changed: boolean, validators: Validators, at: number) => {
    if (changed || savedTextAt === null) {
      // Unknown until stored: a write that fails (quota, a reset in another tab…) leaves it null, so
      // a later confirmation rewrites the text instead of confirming one that isn't stored
      savedTextAt = null
      textWriteAt = at
      void track(
        writeCachedCsv(CSV_URL, { text, savedAt: at, ...validators }).then((ok) => {
          if (!ok || textWriteAt !== at) return
          savedTextAt = at
          // Other tabs on the site's data adopt it from the saved copy (no download of their own)
          announce({ v: 1, type: 'site-saved', savedAt: at })
        })
      )
    } else {
      void track(
        confirmCachedCsv(CSV_URL, { textSavedAt: savedTextAt, savedAt: at, ...validators })
      )
    }
  }

  // The site's CSV: its fetch lifecycle (full load with retries, background refresh with validators,
  // staleness, the current text + validators) lives in the resource; the store only publishes
  const resource = createCsvResource<ParseResult>({
    url: CSV_URL,
    parse: (text, onStrategy) => parseCsvAsync(text, { onStrategy }),
    onLoaded: (loaded) => {
      // (A load still running when the source leaves the site is cancelled by set(): never here)
      // A background refresh can be held by the shrink guard (a full load never is)
      if (loaded.via === 'refresh' && guardSite(loaded)) return
      commitSite(loaded)
    },
    // One contract for every page: on error there is no data (no stale rows from a prior load)
    onFailed: (error) => set({ data: [], warnings: [], error, loading: false }),
    // Still showing the unconfirmed saved copy → say it may be out of date
    onRefreshFailed: () => {
      if (fromCache) set({ revalidateFailed: true })
    },
    onRefreshingChange: (refreshing) => set({ refreshing }),
  })

  // The shrink guard for a background text of the site's CSV (a refresh, or a text another tab
  // saved): true = not to be published now — declined this visit, already waiting for an answer, or
  // held (asked about now)
  const guardSite = (loaded: CsvLoaded<ParseResult>, adopted?: number): boolean => {
    if (declinedOrWaiting(loaded.text)) {
      // Nothing to publish (the data on screen isn't that text, nor is the saved copy), but the
      // server did answer: the "couldn't check" notice is out of date
      if (fields.revalidateFailed) set({ revalidateFailed: false })
      return true
    }
    return (
      loaded.parsed !== null &&
      holdIfShrinks(
        { kind: 'site', loaded, ...(adopted !== undefined && { adopted }) },
        CSV_FILE,
        loaded.parsed
      )
    )
  }
  // A site text the user declined this visit, or the one already waiting for an answer
  const declinedOrWaiting = (text: string) =>
    text === rejectedText || (held?.kind === 'site' && held.loaded.text === text)

  // Publish a load of the site's CSV and save it as the saved copy. `adopted`: the text is another
  // tab's saved copy (written at that time) — already stored, so it becomes the current saved text
  // instead of being written again (which would announce it back)
  const commitSite = (loaded: CsvLoaded<ParseResult>, adopted?: number) => {
    const { via, text, parsed, validators, at, fetch, parseMs, worker } = loaded
    // A newer text (or a full load) supersedes a held one
    if (held?.kind === 'site') dropHeld()
    publish(parsed, 'network', at, { fetch, parseMs, worker, bytes: text.length })
    if (adopted === undefined) saveSiteCopy(text, parsed !== null, validators, at)
    else {
      savedTextAt = adopted
      textWriteAt = null
      // The next refresh asks the server about this text (a 304 if it's still current)
      resource.seed(text, validators)
    }
    if (via === 'load') set({ loading: false })
  }

  // Parse (off the main thread for big files) + publish a text that isn't the site's live CSV: the
  // saved copy, a remembered local file, the demo set. A parse error throws before anything is
  // recorded. Resolves false when superseded (`signal`: the epoch it started under — an abort also
  // stops the parse itself; never thrown, so a superseded parse is never taken for a broken text).
  const apply = async (
    input: CsvInput,
    origin: Exclude<LoadOrigin, 'network'>,
    at: number,
    signal: AbortSignal,
    fetch: FetchTiming,
    // Fields published in the same change as the rows (e.g. the source they belong to), awaited
    // after the parse
    extra: Partial<Fields> | Promise<Partial<Fields>> = {}
  ) => {
    let timed: Timed<ParseResult>
    try {
      timed = await parseTimed(input, { signal })
    } catch (err) {
      if (signal.aborted) return false
      throw err
    }
    const { result: parsed, parseMs, worker } = timed
    if (signal.aborted) return false
    const fields = await extra
    if (signal.aborted) return false
    publish(parsed, origin, at, { fetch, parseMs, worker, bytes: csvSize(input) }, fields)
    return true
  }

  // What the source modules (localSource.ts, the boot sources) get of the store
  const ctx: StoreContext = {
    fields: () => fields,
    set,
    publish,
    apply,
    running,
    epochSignal: () => epoch.signal,
    chooseSource,
    track,
    queueLocal,
    resource,
    announce,
    holdIfShrinks,
    held: () => held,
    markReplacement: (replacement) => {
      nextIsReplacement = replacement
    },
  }
  local = createLocalSource(ctx)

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
  const startSite = async (
    signal: AbortSignal,
    saved: Promise<SavedCsv | null> = readCachedCsv(CSV_URL),
    savedRead = fetchTimer()
  ) => {
    const isActive = () => !signal.aborted
    const entry = await saved
    const read = savedRead()
    if (!isActive()) return
    if (entry) {
      savedTextAt = entry.textSavedAt
      try {
        const validators = { etag: entry.etag, lastModified: entry.lastModified }
        if (await apply(entry.text, 'cache', entry.savedAt, signal, read)) {
          // The saved text is now the current one: the check below revalidates it (a 304 / the same
          // text keeps the data as it is)
          resource.seed(entry.text, validators)
          set({ loading: false })
          void refresh()
        }
        return
      } catch {
        void track(deleteCachedCsv(CSV_URL))
      }
    }
    if (isActive()) refetch()
  }

  // Boot: walk BOOT_SOURCES (demo → remembered local file → site's CSV) until one publishes, fails
  // for good or is superseded
  const start = () => {
    if (running() || disposed) return
    epoch = new AbortController()
    channel = openDataChannel(onChannel)
    // Superseded once the user opens a file / switches source during boot, and on dispose
    const signal = epoch.signal
    const boot: BootContext = { ...ctx, run: {}, local, startSite }
    void track(
      (async () => {
        for (const source of BOOT_SOURCES) {
          if (signal.aborted) return
          if (await source.tryBoot(boot, signal)) return
        }
      })()
    )
  }

  // The shrink guard's answers
  const acceptPending = () => {
    const h = held
    if (!h || !running()) return
    dropHeld()
    if (h.kind === 'site') commitSite(h.loaded, h.adopted)
    // A file being opened meanwhile is the newer choice: the held re-read never overtakes it (as
    // openFileAs never lets a re-read start over an open) — it is simply dropped
    else if (!h.signal.aborted && !fields.opening)
      void track(local.commitOpen(h.file, h.handle, h.parsed, h.timing, true))
  }
  const rejectPending = () => {
    const h = held
    if (!h) return
    dropHeld()
    if (h.kind === 'site') {
      // (The resource keeps it as its current text: the next refresh is conditional — a 304 or the
      // same text costs no parse, and rejectedText keeps it unpublished)
      rejectedText = h.loaded.text
    } else {
      local.rejectHeld(h.file)
    }
  }

  // Back to the site's CSV: forget the local file, then load as at boot (saved copy or full load).
  // `forget`: false when another tab already did (its offer accepted here) — nothing to delete or
  // announce
  const leaveForSite = (forget: boolean) => {
    if (!running() || fields.source.kind === 'site') return
    const signal = chooseSource()
    local.clearHandle()
    if (forget)
      void queueLocal(deleteLocalSource).then(() => announce({ v: 1, type: 'site-chosen' }))
    resource.forget()
    nextIsReplacement = true
    // One change: the local file's rows (and skipped rows) never show under the site's source
    set({ source: SITE, warnings: [], error: null, loading: true, sourceOffer: null })
    void track(startSite(signal))
  }
  const switchToSiteData = () => leaveForSite(true)

  // Another tab's announcement (validated by the channel; untrusted otherwise)
  const onChannel = (message: DataMessage) => {
    if (!running()) return
    switch (message.type) {
      case 'local-opened':
        set({ sourceOffer: { kind: 'local', name: message.name } })
        return
      case 'site-chosen': {
        const src = fields.source
        // This tab's file is no longer remembered; on the site's data already, only an offered
        // file is gone
        if (src.kind === 'local') set({ sourceOffer: { kind: 'site', forgotten: src.name } })
        else if (fields.sourceOffer?.kind === 'local') set({ sourceOffer: null })
        return
      }
      case 'site-saved':
        void track(adoptSaved(message.savedAt))
        return
    }
  }

  // Another tab saved a new text of the site's CSV: on the site's data (and not loading), take it
  // from the saved copy — no download — through the same rules as a refresh (diff, shrink guard).
  // Older than (or as old as) the saved text this tab's data comes from → nothing to do.
  const adoptSaved = async (savedAt: number) => {
    const isStale = (at: number) => savedTextAt !== null && at <= savedTextAt
    // Not while loading, on the error screen (commitSite never clears it) or reading another tab's
    // file (its publish is the replacement: an adoption in between would take that flag)
    const onSite = () =>
      fields.source.kind === 'site' && !fields.loading && fields.error === null && !fields.opening
    if (!onSite() || isStale(savedAt)) return
    const signal = epoch.signal
    const read = fetchTimer()
    const entry = await readCachedCsv(CSV_URL)
    if (signal.aborted || !entry || !onSite() || isStale(entry.textSavedAt)) return
    // Declined / already asked about: not worth a parse
    if (declinedOrWaiting(entry.text)) return
    let timed: Timed<ParseResult>
    try {
      timed = await parseTimed(entry.text, { signal })
    } catch {
      // Superseded, or a text that doesn't parse (the other tab parsed it): keep the data
      return
    }
    if (signal.aborted || !onSite() || isStale(entry.textSavedAt)) return
    const loaded: CsvLoaded<ParseResult> = {
      via: 'refresh',
      text: entry.text,
      parsed: timed.result,
      validators: { etag: entry.etag, lastModified: entry.lastModified },
      at: entry.savedAt,
      fetch: read(),
      parseMs: timed.parseMs,
      worker: timed.worker,
    }
    if (guardSite(loaded, entry.textSavedAt)) return
    commitSite(loaded, entry.textSavedAt)
  }

  // Another tab's source choice, accepted here: the remembered file (read back from IndexedDB) or
  // the site's data — as if chosen in this tab
  const acceptSourceOffer = () => {
    const offer = fields.sourceOffer
    if (!offer || !running()) return
    if (offer.kind === 'site') {
      leaveForSite(false)
      return
    }
    const signal = chooseSource()
    resource.forget()
    nextIsReplacement = true
    set({ sourceOffer: null, opening: true })
    void track(
      (async () => {
        const reads = fetchTimer()
        // loadRemembered sets the remembered file's handle before it publishes — put this tab's
        // back if nothing was published
        const restore = local.keepHandle()
        let shown = false
        try {
          const remembered = await readLocalSource()
          // Forgotten meanwhile (another tab went back to the site's data): keep this tab's data
          if (remembered && !signal.aborted)
            shown = await local.loadRemembered(remembered, signal, reads())
        } catch {
          // Doesn't parse here (the other tab parsed it): keep this tab's data
          if (!signal.aborted) restore()
        } finally {
          if (!signal.aborted) {
            if (!shown) nextIsReplacement = false
            set({ opening: false })
            // Accepted during this tab's first site load: chooseSource() cancelled it — start it
            // again rather than leave the skeleton up with nothing loading
            if (!shown && fields.loading) void track(startSite(signal))
          }
        }
      })()
    )
  }
  const dismissSourceOffer = () => set({ sourceOffer: null })

  // The snapshot: rebuilt only after a change (stable identity in between). Loading wins over a stale
  // error (a Retry in flight); data only once loaded without error.
  const metaActions = {
    refresh,
    openFile: (file: File, fileHandle?: FileSystemFileHandle) => local.openFile(file, fileHandle),
    switchToSiteData,
    refreshLocal: () => local.refreshLocal(),
    reconnect: () => local.reconnect(),
    acceptPending,
    rejectPending,
    acceptSourceOffer,
    dismissSourceOffer,
  }
  const actions = { refetch, ...metaActions }
  // The meta value: the same object until a meta field changes (set() clears it) — so useTvMeta
  // compares by identity, and a progress tick / new data allocates nothing for it. Typed as
  // TvMetaValue: a missing field fails the build.
  let meta: TvMetaValue | null = null
  const getMeta = (): TvMetaValue => {
    if (meta) return meta
    // The META_FIELD fields (not the load state, not the progress ticks — useOpenProgress)
    const picked = Object.fromEntries(META_LIST.map((key) => [key, fields[key]])) as Pick<
      Fields,
      MetaField
    >
    meta = { ...picked, ...metaActions }
    return meta
  }
  let snapshot: TvDataState | null = null
  const getSnapshot = (): TvDataState => {
    if (snapshot) return snapshot
    const { data, loading, error, ...rest } = fields
    const common = { ...rest, ...actions, meta: getMeta() }
    snapshot = loading
      ? { ...common, status: 'loading' }
      : error
        ? { ...common, status: 'error', error }
        : { ...common, status: 'ready', data }
    return snapshot
  }

  return {
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getSnapshot,
    start,
    whenIdle: async () => {
      // A settled step may have started another (boot → its saved-copy write)
      while (pending.size) await Promise.allSettled([...pending])
    },
    dispose: () => {
      // The boot, the site loads and the re-reads in flight are superseded (no new epoch: every
      // action does nothing from now on); an open in flight resolves as overtaken…
      epoch.abort()
      // (and the followed file's watch stops)
      local.dispose()
      // …and its "opening" state must not outlive it
      set({ opening: false, openProgress: null })
      disposed = true
      resource.dispose()
      channel?.close()
      channel = null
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
