// Internal to the TV data store: what tvDataStore.ts shares with its source modules (localSource.ts,
// demoSource.ts, bootSources.ts) — the published fields, the shrink guard's held reload, and the
// store's own operations as one context object. Not app API: importing it outside src/data is
// lint-fenced (eslint.config.js).
import type { TvData } from '../types/series'
import { warningLevel, type CsvWarning } from '../utils/parseSeriesCsv'
import { parseCsvAsync, type ParseCsvOptions, type ParseResult } from '../utils/parseCsvAsync'
import type { CsvInput } from '../utils/csvInput'
import type { TvDataError } from '../utils/dataError'
import type {
  DataSource,
  LastChange,
  LaunchFailure,
  OpenProgress,
  PendingReplace,
  SourceOffer,
} from '../context/useTvDataContext'
import { timedParse, type FetchTiming, type LoadOrigin, type LoadTiming } from '../utils/loadTiming'
import type { CsvLoaded, CsvResource } from '../utils/csvResource'
import type { LoadChange } from '../utils/reuseRows'
import type { LibrarySize } from '../utils/shrinkGuard'
import type { DataMessage } from '../utils/dataChannel'
import type { RecentFile } from '../utils/csvCache'

// The site's CSV chosen as the source: loading until its saved copy or the server answers
export const SITE: DataSource = { kind: 'site', phase: 'booting' }

// The published fields (everything in TvDataState that isn't an action)
export interface Fields {
  data: TvData
  loading: boolean
  // `data` is the first rows of a big file still being parsed (progressive first paint, v0.4.208):
  // published while nothing was on screen, replaced by the full data; no warnings / totals yet
  partial: boolean
  error: TvDataError | null
  // Skipped-row warnings from the last successful parse — surfaced as a banner by AppLayout
  warnings: CsvWarning[]
  // When the current data was loaded (ms since epoch) — the header's "Loaded 2 minutes ago"
  loadedAt: number | null
  // A background refresh is running (the header's spinning Refresh button)
  refreshing: boolean
  // The last published load's fetch / parse durations (load-timing; dev tooltip)
  loadTiming: LoadTiming | null
  // Where the data comes from, and its phase (sourcePhase.ts: changed only through transition());
  // refresh / Retry / auto-refresh only apply to the site's CSV
  source: DataSource
  // A local file is being read / parsed
  opening: boolean
  // How far a big local file's background parse has got (null otherwise)
  openProgress: OpenProgress | null
  // What the last reload of the same source changed (null after a first load / a source choice)
  lastChange: LastChange | null
  // The last file opened from the OS that couldn't be used (announced once by the Data button)
  launchFailed: LaunchFailure | null
  // The server's changes against the saved copy shown at start ("New since your last visit")
  sinceVisit: LoadChange | null
  // A background reload held by the shrink guard, waiting for the user's answer
  pendingReplace: PendingReplace | null
  // Another tab's source choice, offered here (never switched to unasked)
  sourceOffer: SourceOffer | null
  // The last local files opened (the Data panel's Recent list)
  recentFiles: RecentFile[]
}

// How long a load's text and parse took, and its size (characters for a text, bytes for a file) —
// recorded only by publish, so failed / superseded loads record nothing
export interface PublishTiming {
  fetch: FetchTiming
  parseMs: number | null
  worker: boolean
  bytes: number
}

// A background reload the shrink guard holds until the user answers (pendingReplace): the site's
// refresh result (or a text another tab saved — `adopted`: when that saved copy's text was written;
// accepted, it isn't saved again), or a followed file's re-read (with the epoch it was read under)
export type Held =
  | { kind: 'site'; loaded: CsvLoaded<ParseResult>; adopted?: number }
  | {
      kind: 'local'
      file: File
      handle: FileSystemFileHandle | undefined
      parsed: ParseResult
      timing: PublishTiming
      signal: AbortSignal
    }

export const sizeOf = (rows: TvData, warnings: readonly CsvWarning[]): LibrarySize => ({
  rows: rows.length,
  skipped: warnings.filter((w) => warningLevel(w.reason) === 'skipped').length,
})

// Parse (off the main thread for big inputs), timed: the store's one parse call (the site CSV's own
// loads parse inside the resource). A `signal` abort also stops the parse.
export const parseTimed = (input: CsvInput, opts: Omit<ParseCsvOptions, 'onStrategy'> = {}) =>
  timedParse((onStrategy) => parseCsvAsync(input, { ...opts, onStrategy }))

// The store's operations, for its source modules. Staleness is the store's one idiom: capture
// `epochSignal()` at the start of an async step and check `aborted` after each await; a source
// choice goes through `chooseSource()`.
export interface StoreContext {
  // The published fields now
  fields: () => Fields
  set: (patch: Partial<Fields>) => void
  // Publish parsed data (`extra` in the same change); returns what it changed
  publish: (
    parsed: ParseResult | null,
    origin: LoadOrigin,
    at: number,
    timing: PublishTiming,
    extra?: Partial<Fields>
  ) => LoadChange | null
  // Parse + publish a text that isn't the site's live CSV; false when superseded, throws on a
  // parse error
  apply: (
    input: CsvInput,
    origin: Exclude<LoadOrigin, 'network'>,
    at: number,
    signal: AbortSignal,
    fetch: FetchTiming,
    extra?: Partial<Fields> | Promise<Partial<Fields>>
  ) => Promise<boolean>
  // Started and not disposed (the epoch is live)
  running: () => boolean
  epochSignal: () => AbortSignal
  chooseSource: () => AbortSignal
  // Work nobody awaits (whenIdle waits for it)
  track: <T>(p: Promise<T>) => Promise<T>
  // The remembered local file's writes / deletes, in order
  queueLocal: <T>(op: () => Promise<T>) => Promise<T>
  // The site CSV's fetch lifecycle
  resource: CsvResource
  // Tell the other tabs (utils/dataChannel.ts)
  announce: (message: DataMessage) => void
  // The shrink guard: hold the reload `h` (data `parsed`, named `name`) when it would shrink the
  // library on screen too much — true when held. The reload held now.
  holdIfShrinks: (h: Held, name: string, parsed: ParseResult) => boolean
  held: () => Held | null
  // The next publish replaces the data with another source's (no "what changed" for it)
  markReplacement: (replacement: boolean) => void
  // A file was remembered: read the Recent list again
  recentChanged: () => void
}
