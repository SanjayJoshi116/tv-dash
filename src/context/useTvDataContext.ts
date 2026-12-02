import { createContext, useCallback, useContext } from 'react'
import type { TvSeries } from '../types/series'
import type { CsvWarning } from '../utils/parseSeriesCsv'
import type { TvDataError } from '../utils/dataError'
import type { LoadTiming } from '../utils/loadTiming'
import { findShow } from '../utils/derive'
import { useStoreSelector, type ExternalStore } from '../hooks/useStoreSelector'
import { shallowEqual } from '../utils/shallowEqual'

// The store context + consumer hooks live in a component-free module so Fast Refresh never
// recreates the context when TvDataProvider.tsx is edited — a recreated context would leave
// already-loaded pages reading the old one (null → throw). The data / meta values are selectors
// over the one store (no second published copy to keep in sync).

// Where the data comes from: the site's CSV, a file the user opened (remembered), or the dev demo set
// A local file is `follow: 'active'` when the browser lets us re-read it from disk (File System
// Access API), 'needs-permission' after a reload until the user reconnects, 'none' for a copy
// (other browsers, dropped files)
export type LocalFollow = 'none' | 'active' | 'needs-permission'
export type DataSource =
  | { kind: 'site' }
  | { kind: 'local'; name: string; size: number; openedAt: number; follow: LocalFollow }
  | { kind: 'demo' }

// Re-reading a followed file: nothing new, the open result, or why it couldn't be read
export type LocalRefreshResult = { kind: 'unchanged' } | { kind: 'opened'; result: OpenFileResult } | { kind: 'unavailable'; reason: string } | { kind: 'skipped' }

// `superseded`: overtaken by a newer choice (another file, the site's data, the dashboard closing)
// before it finished — nothing changed and nothing is announced. Switch on `status` (exhaustively).
export type OpenFileResult =
  | { status: 'opened'; name: string; shows: number; remembered: boolean }
  | { status: 'failed'; name: string; reason: string }
  | { status: 'superseded'; name: string }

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
  switchToSiteData: () => void
  // Re-read a followed local file if it changed on disk (tab return)
  refreshLocal: () => Promise<LocalRefreshResult>
  // Ask for permission again (must run inside a click) and re-read the file
  reconnect: () => Promise<LocalRefreshResult>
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
  // The data shown is the saved copy from a previous visit and the server check after that instant
  // start failed (StaleDataNotice)
  revalidateFailed: boolean
  // The last published load's fetch / parse durations (null before the first load) — shell only
  loadTiming: LoadTiming | null
}

// The loading → error → data order as a type: `data` exists only once ready, `error` only on failure
type LoadState =
  | { status: 'loading' }
  | { status: 'error'; error: TvDataError }
  | { status: 'ready'; data: TvSeries[] }

export type TvDataState = TvDataCommon & LoadState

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
    case 'loading': return { status: 'loading', refetch: s.refetch }
    case 'error': return { status: 'error', error: s.error, refetch: s.refetch }
    default: return { status: 'ready', data: s.data, refetch: s.refetch }
  }
}

// Everything in the snapshot except the load state, refetch and the fast-changing openProgress — so a
// new store field reaches the shell without another list here
const NOT_META: ReadonlySet<string> = new Set(['status', 'data', 'error', 'refetch', 'openProgress'] satisfies (keyof TvDataState | 'data' | 'error')[])
function selectMeta(s: TvDataState): TvMetaValue {
  return Object.fromEntries(Object.entries(s).filter(([key]) => !NOT_META.has(key))) as TvMetaValue
}

// Shallow-equal selections: the snapshot's actions are stable and unchanged arrays keep their identity,
// so a value changes exactly when one of its own fields does
export function useTvData(): TvDataValue {
  return useStoreSelector(useTvStore('useTvData'), selectData, shallowEqual)
}

export function useTvMeta(): TvMetaValue {
  return useStoreSelector(useTvStore('useTvMeta'), selectMeta, shallowEqual)
}

export type ShowLookup =
  | { status: 'loading' }
  | { status: 'error'; error: TvDataError }
  | { status: 'not-found' }
  | { status: 'found'; show: TvSeries }

function lookupShow(state: LoadState, id: string | undefined): ShowLookup {
  if (state.status !== 'ready') return state.status === 'error' ? { status: 'error', error: state.error } : { status: 'loading' }
  const show = findShow(state.data, id)
  return show ? { status: 'found', show } : { status: 'not-found' }
}

// Same status and the same show object (rows equal to the previous data keep their objects)
const sameLookup = (a: ShowLookup, b: ShowLookup) =>
  a.status === b.status
  && (a.status !== 'found' || (b.status === 'found' && a.show === b.show))
  && (a.status !== 'error' || (b.status === 'error' && a.error === b.error))

// The show a `/shows/:id` param points at, with the load state (findShow's canonical-id rule). Reads
// the store through a selector: a refresh that changes other shows only doesn't re-render the caller.
export function useShow(id: string | undefined): ShowLookup {
  const store = useTvStore('useShow')
  const select = useCallback((state: TvDataState) => lookupShow(state, id), [id])
  return useStoreSelector(store, select, sameLookup)
}

// One shared empty array: hooks above a page's DataGate key memos on `data`, so "no data yet"
// must not be a new array every render
const NO_DATA: TvSeries[] = []

// The loaded rows, or an empty list while loading / after an error
export function readyData(state: TvDataValue): TvSeries[] {
  return state.status === 'ready' ? state.data : NO_DATA
}

const selectOpenProgress = (state: TvDataState) => state.openProgress ?? null

// A big local file's background parse ({ name, percent } or null), straight from the store — only the
// caller re-renders on each step (the shell's progress chip)
export function useOpenProgress(): OpenProgress | null {
  return useStoreSelector(useTvStore('useOpenProgress'), selectOpenProgress)
}
