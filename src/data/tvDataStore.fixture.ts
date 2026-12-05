import { vi } from 'vitest'
import type { Scheduler } from 'fast-check'
import { IDBFactory } from 'fake-indexeddb'
import type { TvDataState } from '../context/useTvDataContext'
import type { TvData } from '../types/series'
import type * as CsvCache from '../utils/csvCache'
import type { ParseCsvOptions, ParseResult } from '../utils/parseCsvAsync'
import type { CsvInput } from '../utils/csvInput'
import { parseSeriesCsv } from '../utils/parseSeriesCsv'
import { csv, withId } from '../utils/parseSeriesCsv.fixture'
import { fakeResponse, type FakeResponse } from '../utils/csvFetch.fixture'

// Shared fakes for the TV data store's tests (tvDataStore*.test.ts)

// A fresh in-memory IndexedDB (tests without it run with no cache)
export const withIdb = () => vi.stubGlobal('indexedDB', new IDBFactory())

// The rows of a ready state; [] otherwise
export const rowsOf = (s: TvDataState): TvData => (s.status === 'ready' ? s.data : [])
export const errorOf = (s: TvDataState) => (s.status === 'error' ? s.error : null)

// ---------------------------------------------------------------------------------------------
// A schedulable world for the model-based test (tvDataStore.model.test.ts): every async boundary the
// store crosses — the IndexedDB reads / writes (csvCache), the site CSV's fetch, the parse, a file
// handle's permission checks and reads — resolves only when the fast-check scheduler releases it, so
// the scheduler decides the interleaving. Rows carry their origin in the TV ID range (originOf).

// Site rows: 1000–1999 · the remembered file at boot: 9000 · the k-th opened file: 20000 + k
export const SITE_TEXT_A = csv(withId('1001'), withId('1002'))
export const SITE_TEXT_B = csv(withId('1001'), withId('1003'))
export const REMEMBERED_NAME = 'remembered.csv'
const REMEMBERED_TEXT = csv(withId('9000'))
// Opened file names: `file<k>.csv` (valid) or `bad<k>.csv` (parses with a fatal error)
export const openedName = (k: number, bad: boolean) => `${bad ? 'bad' : 'file'}${k}.csv`
const textOfName = (name: string): string => {
  if (name === REMEMBERED_NAME) return REMEMBERED_TEXT
  const m = /^file(\d+)\.csv$/.exec(name)
  return m ? csv(withId(String(20000 + Number(m[1])))) : 'not,a library\n1,2'
}

// Where a row came from: 'site' or the name of the file it was read from
export function originOf(tvId: number): string {
  if (tvId >= 1000 && tvId < 2000) return 'site'
  if (tvId === 9000) return REMEMBERED_NAME
  if (tvId >= 20000) return openedName(tvId - 20000, false)
  return `unknown(${tvId})`
}

export interface StoreWorld {
  s: Scheduler
  // What the site serves now
  siteText: string
  // IndexedDB: the saved site copy and the remembered local file
  cached: CsvCache.SavedCsv | null
  remembered: CsvCache.RememberedFile | null
}

let world: StoreWorld | null = null
export function setStoreWorld(w: StoreWorld | null) {
  world = w
}
const current = (): StoreWorld => {
  if (!world) throw new Error('setStoreWorld() first')
  return world
}

// Released by the scheduler; `value` runs at release (it reads / changes the world then)
function sched<T>(label: string, value: () => T | Promise<T>): Promise<T> {
  return current()
    .s.schedule(Promise.resolve(label), label)
    .then(() => value())
}

export function csvFile(name: string, lastModified = 0): File {
  return new File([textOfName(name)], name, { type: 'text/csv', lastModified })
}

// A followed file's handle: permission granted unless `permission` says otherwise; every read
// returns the same content with a newer modification time (so a re-read always re-opens)
export function fakeHandle(
  name: string,
  { permission = 'granted' }: { permission?: PermissionState } = {}
): FileSystemFileHandle {
  let modified = 0
  const handle = {
    kind: 'file',
    name,
    queryPermission: () => sched(`queryPermission ${name}`, () => permission),
    requestPermission: () => sched(`requestPermission ${name}`, () => 'granted' as const),
    getFile: () => sched(`getFile ${name}`, () => csvFile(name, ++modified)),
  }
  return handle as unknown as FileSystemFileHandle
}

export function rememberedFile(withHandle: boolean): CsvCache.RememberedFile {
  return {
    name: REMEMBERED_NAME,
    size: REMEMBERED_TEXT.length,
    openedAt: 1,
    content: REMEMBERED_TEXT,
    ...(withHandle && { handle: fakeHandle(REMEMBERED_NAME), lastModified: 0 }),
  }
}

export const savedSiteCopy = (): CsvCache.SavedCsv => ({
  text: SITE_TEXT_A,
  savedAt: 1,
  textSavedAt: 1,
  etag: null,
  lastModified: null,
})

type FakedCsvCache = Pick<
  typeof CsvCache,
  | 'readBoot'
  | 'readCachedCsv'
  | 'writeCachedCsv'
  | 'confirmCachedCsv'
  | 'deleteCachedCsv'
  | 'deleteLocalSource'
  | 'rememberLocalFile'
  | 'readLocalSource'
  | 'readRecentFiles'
  | 'readRecentFile'
>

// vi.mock('../utils/csvCache', ...) for the model test
export const fakeCsvCache: FakedCsvCache = {
  readBoot: () =>
    sched('readBoot', () => {
      const w = current()
      return { local: w.remembered, site: w.remembered ? null : w.cached, localUnreadable: false }
    }),
  readCachedCsv: () => sched('readCachedCsv', () => current().cached),
  writeCachedCsv: (_key, entry) =>
    sched('writeCachedCsv', () => {
      current().cached = { ...entry, textSavedAt: entry.savedAt }
      return true
    }),
  confirmCachedCsv: () => sched('confirmCachedCsv', () => undefined),
  deleteCachedCsv: () =>
    sched('deleteCachedCsv', () => {
      current().cached = null
    }),
  deleteLocalSource: () =>
    sched('deleteLocalSource', () => {
      current().remembered = null
    }),
  rememberLocalFile: (file, meta, opts = {}) =>
    sched(`rememberLocalFile ${file.name}`, () => {
      if (opts.signal?.aborted) return false
      current().remembered = {
        name: file.name,
        size: file.size,
        openedAt: meta.openedAt,
        content: file,
        lastModified: file.lastModified,
        ...(opts.handle && { handle: opts.handle }),
      }
      return true
    }),
  // (No model command reaches these: the Recent list stays empty)
  readLocalSource: () => sched('readLocalSource', () => current().remembered),
  readRecentFiles: () => Promise.resolve([]),
  readRecentFile: () => Promise.resolve(null),
}

// vi.mock('../utils/parseCsvAsync', ...) for the model test: the real parser, released by the
// scheduler (a File is parsed from its name's content — no async read outside the scheduler)
export function fakeParseCsvAsync(
  input: CsvInput,
  opts: ParseCsvOptions = {}
): Promise<ParseResult> {
  const text = typeof input === 'string' ? input : textOfName((input as File).name)
  return sched('parse', () => {
    opts.onStrategy?.(false)
    return parseSeriesCsv(text)
  })
}

// The global fetch for the model test: the site's current text, released by the scheduler; an
// aborted request rejects like the real one
export function fakeFetch(_url: string, init: RequestInit = {}): Promise<FakeResponse> {
  return sched('fetch', () => {
    if (init.signal?.aborted) throw new DOMException('The operation was aborted.', 'AbortError')
    return fakeResponse(current().siteText)
  })
}
