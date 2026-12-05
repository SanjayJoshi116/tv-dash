import { createContext, useCallback, useContext } from 'react'
import type { TvSeries, TvData } from '../types/series'
import type { CsvWarning } from '../utils/parseSeriesCsv'
import type { TvDataError } from '../utils/dataError'
import type { LoadOrigin, LoadTiming } from '../utils/loadTiming'
import type { LoadChange } from '../utils/reuseRows'
import { findShow } from '../utils/derive'
import { useStoreSelector, type ExternalStore } from '../hooks/useStoreSelector'
import { shallowEqual } from '../utils/shallowEqual'
import type { HoldReason, LibrarySize } from '../utils/shrinkGuard'
import type { RecentFile } from '../utils/csvCache'

// The store context + consumer hooks live in a component-free module so Fast Refresh never
// recreates the context when TvDataProvider.tsx is edited — a recreated context would leave
// already-loaded pages reading the old one (null → throw). The data / meta values are selectors
// over the one store (no second published copy to keep in sync).

// Where the data comes from: the site's CSV, a file the user opened (remembered), or the dev demo set
// — each with its own phase, so a combination that means nothing (a local file "out of date") can't be
// written. Phases change only through `transition()` (src/data/sourcePhase.ts).
// Site: `booting` — loading, nothing shown yet (also a Retry); `cached-checking` — the saved copy from
// a previous visit is shown, not yet confirmed by the server; `stale` — that check failed (the "may be
// out of date" notice); `fresh` — the server's data; `failed` — the full load failed (the error screen).
export type SitePhase = 'booting' | 'cached-checking' | 'stale' | 'fresh' | 'failed'
// Local: `following` — the browser lets us re-read it from disk (File System Access API);
// `needs-permission` — after a reload, until the user reconnects; `ready` — a copy (other browsers,
// dropped files, a followed file that was moved)
export type LocalPhase = 'ready' | 'following' | 'needs-permission'
export type DataSource =
  | { kind: 'site'; phase: SitePhase }
  | { kind: 'local'; phase: LocalPhase; name: string; size: number; openedAt: number }
  | { kind: 'demo'; phase: 'ready' }

// Re-reading a followed file: nothing new, the open result, or why it couldn't be read
export type LocalRefreshResult =
  | { kind: 'unchanged' }
  | { kind: 'opened'; result: OpenFileResult }
  | { kind: 'unavailable'; reason: string }
  | { kind: 'skipped' }

// `superseded`: overtaken by a newer choice (another file, the site's data, the dashboard closing)
// before it finished — nothing changed and nothing is announced. `held`: a followed file's re-read
// that would shrink the library a lot — kept for the user to confirm (pendingReplace), nothing
// changed yet. Switch on `status` (exhaustively).
export type OpenFileResult =
  | { status: 'opened'; name: string; shows: number; remembered: boolean }
  | { status: 'failed'; name: string; reason: string }
  | { status: 'superseded'; name: string }
  | { status: 'held'; name: string }

// What the last reload of the same source changed (a refresh, a followed file's re-read, the check
// after an instant start); null after a first load or a source choice (a replacement, not a change)
export interface LastChange {
  change: LoadChange
  origin: LoadOrigin
  at: number
}

// A background reload held by the shrink guard (utils/shrinkGuard.ts): the current and the new
// library's show / skipped-row counts, the rule that held it, and what the new data is (a file name
// or the site's CSV)
export interface PendingReplace {
  name: string
  current: LibrarySize
  next: LibrarySize
  reason: HoldReason
}

// Another tab chose a source (utils/dataChannel.ts): offered here, never switched to unasked. 'local':
// it opened `name`, now the remembered file. 'site': it went back to the site's data — `forgotten`
// names the file this tab shows, which is no longer remembered (offered only to a tab on a file)
export type SourceOffer = { kind: 'local'; name: string } | { kind: 'site'; forgotten: string }

export interface OpenProgress {
  name: string
  percent: number
}

// Data-source controls, shared by the source hook and the meta context
interface TvSourceControls {
  source: DataSource
  // A local file is being read / parsed
  opening: boolean
  // A big local file's background parse: its name and the whole percent processed (null otherwise)
  openProgress: OpenProgress | null
  // `handle`: the file on disk (File System Access API) — the source is then followed
  openFile: (file: File, handle?: FileSystemFileHandle) => Promise<OpenFileResult>
  // Back to the site's data: the remembered file is forgotten at once. undoSwitch opens it again from
  // a copy kept in memory until the Undo offer closes (confirmForget drops the copy)
  switchToSiteData: () => void
  confirmForget: () => void
  undoSwitch: () => void
  // The last local files opened (Data panel → Recent), newest first; reopen one by its id (inside a
  // click: a kept handle asks for permission again)
  recentFiles: RecentFile[]
  openRecent: (id: number) => Promise<OpenFileResult>
  // Re-read a followed local file if it changed on disk (tab return)
  refreshLocal: () => Promise<LocalRefreshResult>
  // Ask for permission again (must run inside a click) and re-read the file
  reconnect: () => Promise<LocalRefreshResult>
  // A background reload waiting for the user's confirmation (shrink guard); null otherwise
  pendingReplace: PendingReplace | null
  // Load the held data anyway / keep the current data (the same new text isn't asked again)
  acceptPending: () => void
  rejectPending: () => void
  // Another tab's source choice, offered here (null otherwise)
  sourceOffer: SourceOffer | null
  // Switch to it (the remembered file / the site's data) / keep this tab's data
  acceptSourceOffer: () => void
  dismissSourceOffer: () => void
  // The Data panel's "Copy diagnostics": version, browser, source and the last loading steps as plain
  // text — no show data, titles, TV IDs or file names (src/data/storeLog.ts)
  diagnostics: () => string
}

// What the TV data store (data/tvDataStore.ts) publishes: the load state plus shell-level fields
interface TvDataCommon extends TvSourceControls {
  // Skipped-row warnings from the last successful parse ([] unless ready)
  warnings: CsvWarning[]
  // Full reload: back to `loading`, data cleared on failure (the error screen's Retry)
  refetch: () => void
  // Background reload: state untouched until it succeeds; resolves false on failure
  refresh: () => Promise<boolean>
  refreshing: boolean
  // When the current data was loaded (ms since epoch); null before the first success. For the
  // saved copy shown at boot: when it was saved.
  loadedAt: number | null
  // The last published load's fetch / parse durations (null before the first load) — shell only
  loadTiming: LoadTiming | null
  // What the last reload of the same source changed (refresh / re-read confirmations)
  lastChange: LastChange | null
  // What the server's data changed against the saved copy shown at start ("New since your last
  // visit"); null when nothing changed, the check failed, or another source was chosen
  sinceVisit: LoadChange | null
  // A file opened from the OS (file handler) that couldn't be used: announced once (a new object per
  // failure); the data shown stays as it was
  launchFailed: LaunchFailure | null
}

export interface LaunchFailure {
  name: string
  reason: string
}

// The loading → error → data order as a type: `data` exists only once ready, `error` only on failure.
// `partial`: the first rows of a big file still being parsed (progressive first paint) — lists may
// show them, totals / statistics wait for the full data (DataGate `whole`)
type LoadState =
  | { status: 'loading' }
  | { status: 'error'; error: TvDataError }
  | { status: 'ready'; data: TvData; partial?: true }

// `meta`: the meta value as one object, replaced only when one of its fields changes (useTvMeta)
export type TvDataState = TvDataCommon & LoadState & { meta: TvMetaValue }

// The data value — what pages read (useTvData). Changes only with status / data / error, so a
// background refresh's spinner or an unchanged CSV's new `loadedAt` re-renders no page. The
// per-data index is getTvIndex(data) (cached per array).
export type TvDataValue = { refetch: () => void } & LoadState

// The meta value (useTvMeta) — the shell's warning banner, notices, Refresh data and data-source controls
// (Not openProgress: it changes up to 10 times a second while a big file parses — read it with
// useOpenProgress(), so only the progress chip re-renders, not the shell)
export type TvMetaValue = Omit<TvDataCommon, 'refetch' | 'openProgress'>

// The store (stable) — every hook below is a selector over it that re-renders only on its slice.
// null default: a consumer outside TvDataProvider is a wiring bug — fail loudly instead of rendering
// a fake loading state forever with a no-op refetch.
export const TvDataStoreContext = createContext<ExternalStore<TvDataState> | null>(null)

function useTvStore(hook: string): ExternalStore<TvDataState> {
  const store = useContext(TvDataStoreContext)
  if (!store) throw new Error(`${hook} must be used within TvDataProvider`)
  return store
}

function selectData(s: TvDataState): TvDataValue {
  switch (s.status) {
    case 'loading':
      return { status: 'loading', refetch: s.refetch }
    case 'error':
      return { status: 'error', error: s.error, refetch: s.refetch }
    default:
      return {
        status: 'ready',
        data: s.data,
        refetch: s.refetch,
        ...(s.partial && { partial: true as const }),
      }
  }
}

// The store keeps the meta value as one object (the snapshot's `meta`), replaced only when one of its
// fields changes — selected as is and compared by identity
const selectMeta = (s: TvDataState): TvMetaValue => s.meta

// The data value: a shallow-equal selection — the snapshot's actions are stable and unchanged arrays
// keep their identity, so it changes exactly when one of its own fields does
export function useTvData(): TvDataValue {
  return useStoreSelector(useTvStore('useTvData'), selectData, shallowEqual)
}

const selectSinceVisit = (s: TvDataState): LoadChange | null => s.meta.sinceVisit

// "New since your last visit" alone — pages mark those shows without re-rendering on every meta
// change (refreshing, opening…)
export function useSinceVisit(): LoadChange | null {
  return useStoreSelector(useTvStore('useSinceVisit'), selectSinceVisit)
}

export function useTvMeta(): TvMetaValue {
  return useStoreSelector(useTvStore('useTvMeta'), selectMeta)
}

export type ShowLookup =
  | { status: 'loading' }
  | { status: 'error'; error: TvDataError }
  | { status: 'not-found' }
  | { status: 'found'; show: TvSeries }

function lookupShow(state: LoadState, id: string | undefined): ShowLookup {
  if (state.status !== 'ready')
    return state.status === 'error'
      ? { status: 'error', error: state.error }
      : { status: 'loading' }
  const show = findShow(state.data, id)
  // Not among the first rows of a file still being parsed: maybe among the rest
  return show
    ? { status: 'found', show }
    : state.partial
      ? { status: 'loading' }
      : { status: 'not-found' }
}

// Same status and the same show object (rows equal to the previous data keep their objects)
const sameLookup = (a: ShowLookup, b: ShowLookup) =>
  a.status === b.status &&
  (a.status !== 'found' || (b.status === 'found' && a.show === b.show)) &&
  (a.status !== 'error' || (b.status === 'error' && a.error === b.error))

// The show a `/shows/:id` param points at, with the load state (findShow's canonical-id rule). Reads
// the store through a selector: a refresh that changes other shows only doesn't re-render the caller.
export function useShow(id: string | undefined): ShowLookup {
  const store = useTvStore('useShow')
  const select = useCallback((state: TvDataState) => lookupShow(state, id), [id])
  return useStoreSelector(store, select, sameLookup)
}

// One shared empty array: hooks above a page's DataGate key memos on `data`, so "no data yet"
// must not be a new array every render
const NO_DATA: TvData = []

// The loaded rows, or an empty list while loading / after an error
export function readyData(state: TvDataValue): TvData {
  return state.status === 'ready' ? state.data : NO_DATA
}

const selectOpenProgress = (state: TvDataState) => state.openProgress ?? null

// A big local file's background parse ({ name, percent } or null), straight from the store — only the
// caller re-renders on each step (the shell's progress chip)
export function useOpenProgress(): OpenProgress | null {
  return useStoreSelector(useTvStore('useOpenProgress'), selectOpenProgress)
}
