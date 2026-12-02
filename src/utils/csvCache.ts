import { CSV_DB_NAME } from './settings'
import { runTx, type IdbSpec } from './idb'

// The last successfully loaded CSV, kept in IndexedDB (this origin only) so the next visit can show it
// at once and revalidate in the background. Every call degrades to "no cache" — blocked, missing or
// hanging IndexedDB (private modes, storage pressure) never breaks loading. Never throws.

// v2 adds the `source` store (a local CSV the user opened)
const DB_VERSION = 2
const CSV_STORE = 'csv'
const SOURCE_STORE = 'source'
const LOCAL_KEY = 'local'

export interface CachedCsv {
  text: string
  // When the server last confirmed this text (a 200 or a 304)
  savedAt: number
  etag: string | null
  lastModified: string | null
}

const DB: IdbSpec = { name: CSV_DB_NAME, version: DB_VERSION, stores: [CSV_STORE, SOURCE_STORE] }

// One request in its own transaction (utils/idb.ts); null when unavailable or nothing stored
async function run<T>(storeName: string, mode: IDBTransactionMode, op: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  return (await runTx(DB, storeName, mode, op))?.result ?? null
}

function isCachedCsv(v: unknown): v is CachedCsv {
  if (!v || typeof v !== 'object') return false
  const e = v as Record<string, unknown>
  const optString = (x: unknown) => x === null || typeof x === 'string'
  return typeof e.text === 'string' && typeof e.savedAt === 'number' && Number.isFinite(e.savedAt)
    && optString(e.etag) && optString(e.lastModified)
}

// The saved copy for `key` (the CSV URL — a sub-path build never reads a root build's copy), or
// null when there is none or it isn't a well-formed entry
export async function readCachedCsv(key: string): Promise<CachedCsv | null> {
  const value = await run<unknown>(CSV_STORE, 'readonly', store => store.get(key))
  return isCachedCsv(value) ? value : null
}

export async function writeCachedCsv(key: string, entry: CachedCsv): Promise<void> {
  await run(CSV_STORE, 'readwrite', store => store.put(entry, key))
}

export async function deleteCachedCsv(key: string): Promise<void> {
  await run(CSV_STORE, 'readwrite', store => store.delete(key))
}

// A CSV the user opened from disk — remembered until "Use the site's data" or a reset
export interface LocalSource {
  name: string
  size: number
  openedAt: number
  text: string
  // v0.4.75, where the browser allows it: the file on disk (structured-cloneable) and its
  // modification time when `text` was read — to follow changes
  handle?: FileSystemFileHandle
  lastModified?: number
}

function isLocalSource(v: unknown): v is LocalSource {
  if (!v || typeof v !== 'object') return false
  const e = v as Record<string, unknown>
  return typeof e.name === 'string' && typeof e.size === 'number' && typeof e.openedAt === 'number' && typeof e.text === 'string'
    && (e.lastModified === undefined || typeof e.lastModified === 'number')
    && (e.handle === undefined || (typeof e.handle === 'object' && e.handle !== null && typeof (e.handle as { getFile?: unknown }).getFile === 'function'))
}

export async function readLocalSource(): Promise<LocalSource | null> {
  const value = await run<unknown>(SOURCE_STORE, 'readonly', store => store.get(LOCAL_KEY))
  return isLocalSource(value) ? value : null
}

// false when it couldn't be stored (the file still works for this visit)
export async function writeLocalSource(entry: LocalSource): Promise<boolean> {
  const key = await run(SOURCE_STORE, 'readwrite', store => store.put(entry, LOCAL_KEY))
  return key !== null
}

export async function deleteLocalSource(): Promise<void> {
  await run(SOURCE_STORE, 'readwrite', store => store.delete(LOCAL_KEY))
}
