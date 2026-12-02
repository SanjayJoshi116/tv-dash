import { createContext, useContext } from 'react'
import type { TvSeries } from '../types/series'
import type { CsvWarning } from '../utils/parseSeriesCsv'
import type { TvDataError } from '../utils/dataError'
import { findShow } from '../utils/derive'

// Context objects + consumer hooks live in a component-free module so Fast Refresh never
// recreates the contexts when TvDataProvider.tsx is edited — a recreated context would leave
// already-loaded pages reading the old one (null → throw).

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

export type OpenFileResult =
  | { ok: true; name: string; shows: number; remembered: boolean }
  | { ok: false; name: string; reason: string }

// Data-source controls, shared by the source hook and the meta context
interface TvSourceControls {
  source: DataSource
  // A local file is being read / parsed
  opening: boolean
  // `handle`: the file on disk (File System Access API) — the source is then followed
  openFile: (file: File, handle?: FileSystemFileHandle) => Promise<OpenFileResult>
  switchToSiteData: () => void
  // Re-read a followed local file if it changed on disk (tab return)
  refreshLocal: () => Promise<LocalRefreshResult>
  // Ask for permission again (must run inside a click) and re-read the file
  reconnect: () => Promise<LocalRefreshResult>
}

// What the fetch lifecycle (useTvDataSource) returns: the load state plus shell-level fields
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
}

// The loading → error → data order as a type: `data` exists only once ready, `error` only on failure
type LoadState =
  | { status: 'loading' }
  | { status: 'error'; error: TvDataError }
  | { status: 'ready'; data: TvSeries[] }

export type TvDataState = TvDataCommon & LoadState

// The data context — what pages subscribe to. Changes only with status / data / error, so a
// background refresh's spinner or an unchanged CSV's new `loadedAt` re-renders no page. The
// per-data index is getTvIndex(data) (cached per array).
export type TvDataValue = { refetch: () => void } & LoadState

// The meta context — the shell's warning banner, notices, Refresh data and data-source controls
export type TvMetaValue = Omit<TvDataCommon, 'refetch'>

// null defaults: a consumer outside TvDataProvider is a wiring bug — fail loudly instead of
// rendering a fake loading state forever with a no-op refetch
export const TvDataContext = createContext<TvDataValue | null>(null)
export const TvMetaContext = createContext<TvMetaValue | null>(null)

export function useTvData(): TvDataValue {
  const ctx = useContext(TvDataContext)
  if (!ctx) throw new Error('useTvData must be used within TvDataProvider')
  return ctx
}

export function useTvMeta(): TvMetaValue {
  const ctx = useContext(TvMetaContext)
  if (!ctx) throw new Error('useTvMeta must be used within TvDataProvider')
  return ctx
}

export type ShowLookup =
  | { status: 'loading' }
  | { status: 'error'; error: TvDataError }
  | { status: 'not-found' }
  | { status: 'found'; show: TvSeries }

// The show a `/shows/:id` param points at, with the load state (findShow's canonical-id rule)
export function useShow(id: string | undefined): ShowLookup {
  const state = useTvData()
  if (state.status !== 'ready') return state.status === 'error' ? { status: 'error', error: state.error } : { status: 'loading' }
  const show = findShow(state.data, id)
  return show ? { status: 'found', show } : { status: 'not-found' }
}

// One shared empty array: hooks above a page's DataGate key memos on `data`, so "no data yet"
// must not be a new array every render
const NO_DATA: TvSeries[] = []

// The loaded rows, or an empty list while loading / after an error
export function readyData(state: TvDataValue): TvSeries[] {
  return state.status === 'ready' ? state.data : NO_DATA
}
