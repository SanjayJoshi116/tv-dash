import { CSV_DB_NAME } from './settings'
import { runTx, type IdbSpec } from './idb'
import type { CsvInput } from './csvInput'

// The last successfully loaded CSV, kept in IndexedDB (this origin only) so the next visit can show it
// at once and revalidate in the background. Every call degrades to "no cache" — blocked, missing or
// hanging IndexedDB (private modes, storage pressure) never breaks loading. Never throws.

// v2 adds the `source` store (a local CSV the user opened); v3 the `csvMeta` store (the saved copy's
// confirmation record, so a confirmation doesn't rewrite the whole text); v4 the `recent` store (the
// last local files opened — the Data panel's Recent list)
const DB_VERSION = 4
const CSV_STORE = 'csv'
const META_STORE = 'csvMeta'
const SOURCE_STORE = 'source'
const RECENT_STORE = 'recent'
const LOCAL_KEY = 'local'

export interface CachedCsv {
  text: string
  // When the server last confirmed this text (a 200 or a 304)
  savedAt: number
  etag: string | null
  lastModified: string | null
}

// A saved copy as read: plus when its text was written — what a later confirmation refers to
export interface SavedCsv extends CachedCsv {
  textSavedAt: number
}

// A confirmation of the stored text: the text itself isn't rewritten. Applies only while the stored
// text is the one written at `textSavedAt` (else ignored: the text's own fields are used).
export interface CsvConfirmation {
  textSavedAt: number
  savedAt: number
  etag: string | null
  lastModified: string | null
}

const DB: IdbSpec = {
  name: CSV_DB_NAME,
  version: DB_VERSION,
  stores: [CSV_STORE, SOURCE_STORE, META_STORE, RECENT_STORE],
}

// One request in its own transaction (utils/idb.ts); null when unavailable or nothing stored
async function run<T>(
  storeName: string,
  mode: IDBTransactionMode,
  op: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T | null> {
  return (await runTx(DB, storeName, mode, (tx) => op(tx.objectStore(storeName))))?.result ?? null
}

const optString = (x: unknown) => x === null || typeof x === 'string'
const finiteNumber = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)

function isCachedCsv(v: unknown): v is CachedCsv {
  if (!v || typeof v !== 'object') return false
  const e = v as Record<string, unknown>
  return (
    typeof e.text === 'string' &&
    finiteNumber(e.savedAt) &&
    optString(e.etag) &&
    optString(e.lastModified)
  )
}

function isConfirmation(v: unknown): v is CsvConfirmation {
  if (!v || typeof v !== 'object') return false
  const e = v as Record<string, unknown>
  return (
    finiteNumber(e.textSavedAt) &&
    finiteNumber(e.savedAt) &&
    optString(e.etag) &&
    optString(e.lastModified)
  )
}

// The text entry with its confirmation applied — only a confirmation of this very text
function savedCopy(text: unknown, meta: unknown): SavedCsv | null {
  if (!isCachedCsv(text)) return null
  const { text: body, savedAt, etag, lastModified } = text
  if (isConfirmation(meta) && meta.textSavedAt === savedAt) {
    return {
      text: body,
      savedAt: meta.savedAt,
      etag: meta.etag,
      lastModified: meta.lastModified,
      textSavedAt: savedAt,
    }
  }
  return { text: body, savedAt, etag, lastModified, textSavedAt: savedAt }
}

// Request the saved copy's two records in `tx`; the returned function reads them once it completed
function requestSaved(tx: IDBTransaction, key: string): () => SavedCsv | null {
  const text = tx.objectStore(CSV_STORE).get(key)
  const meta = tx.objectStore(META_STORE).get(key)
  return () => savedCopy(text.result, meta.result)
}

// The saved copy for `key` (the CSV URL — a sub-path build never reads a root build's copy), or
// null when there is none or it isn't a well-formed entry
export async function readCachedCsv(key: string): Promise<SavedCsv | null> {
  let saved: (() => SavedCsv | null) | undefined
  const res = await runTx(DB, [CSV_STORE, META_STORE], 'readonly', (tx) => {
    saved = requestSaved(tx, key)
  })
  return res && saved ? saved() : null
}

// A new text (and its confirmation) in one transaction; false when it couldn't be stored
export async function writeCachedCsv(key: string, entry: CachedCsv): Promise<boolean> {
  const { text, savedAt, etag, lastModified } = entry
  const res = await runTx(DB, [CSV_STORE, META_STORE], 'readwrite', (tx) => {
    tx.objectStore(CSV_STORE).put({ text, savedAt, etag, lastModified }, key)
    tx.objectStore(META_STORE).put(
      { textSavedAt: savedAt, savedAt, etag, lastModified } satisfies CsvConfirmation,
      key
    )
  })
  return res !== null
}

// The server confirmed the stored text again (a 304 / the same text): only the small record is written
export async function confirmCachedCsv(key: string, confirmation: CsvConfirmation): Promise<void> {
  await run(META_STORE, 'readwrite', (store) => store.put(confirmation, key))
}

export async function deleteCachedCsv(key: string): Promise<void> {
  await runTx(DB, [CSV_STORE, META_STORE], 'readwrite', (tx) => {
    tx.objectStore(CSV_STORE).delete(key)
    tx.objectStore(META_STORE).delete(key)
  })
}

// A CSV the user opened from disk — remembered until "Use the site's data" or a reset. Its content is
// exactly one of: `blob` (v0.4.94 — the File itself, kept in the browser's blob store, no string
// clone) or `text` (older entries, and where the browser can't store the Blob)
interface LocalSourceBase {
  name: string
  size: number
  openedAt: number
  // v0.4.75, where the browser allows it: the file on disk (structured-cloneable) and its
  // modification time when the content was read — to follow changes
  handle?: FileSystemFileHandle
  lastModified?: number
}
export type LocalSource = LocalSourceBase &
  ({ blob: Blob; text?: undefined } | { text: string; blob?: undefined })

const isBlobLike = (x: unknown): x is Blob =>
  typeof x === 'object' &&
  x !== null &&
  typeof (x as Blob).text === 'function' &&
  typeof (x as Blob).size === 'number'

function isLocalSource(v: unknown): v is LocalSource {
  if (!v || typeof v !== 'object') return false
  const e = v as Record<string, unknown>
  const hasText = typeof e.text === 'string'
  const hasBlob = isBlobLike(e.blob)
  return (
    typeof e.name === 'string' &&
    typeof e.size === 'number' &&
    typeof e.openedAt === 'number' &&
    hasText !== hasBlob &&
    (hasText || e.text === undefined) &&
    (hasBlob || e.blob === undefined) &&
    (e.lastModified === undefined || typeof e.lastModified === 'number') &&
    (e.handle === undefined ||
      (typeof e.handle === 'object' &&
        e.handle !== null &&
        typeof (e.handle as { getFile?: unknown }).getFile === 'function'))
  )
}

// The remembered file as read: whichever content the record holds, as the parser's input — callers
// never unpack `blob` / `text` themselves
export interface RememberedFile extends LocalSourceBase {
  content: CsvInput
}

function toRemembered(e: LocalSource): RememberedFile {
  const { name, size, openedAt, handle, lastModified } = e
  const content: CsvInput = e.blob !== undefined ? e.blob : e.text
  return {
    name,
    size,
    openedAt,
    content,
    ...(handle !== undefined && { handle }),
    ...(lastModified !== undefined && { lastModified }),
  }
}

export async function readLocalSource(): Promise<RememberedFile | null> {
  const value = await run<unknown>(SOURCE_STORE, 'readonly', (store) => store.get(LOCAL_KEY))
  return isLocalSource(value) ? toRemembered(value) : null
}

// One write of the record; false when it couldn't be stored. Tests only (they seed exact records with
// it; lint-fenced, see eslint.config.js) — the app remembers a file through rememberLocalFile.
export async function writeLocalSource(entry: LocalSource): Promise<boolean> {
  const key = await run(SOURCE_STORE, 'readwrite', (store) => store.put(entry, LOCAL_KEY))
  return key !== null
}

// Remember a file the user opened, as well as this browser can store it: the File itself (a Blob —
// no string clone) with its handle, then without the handle (one that can't be cloned — some private
// modes), then the same two with its text (where the Blob can't be stored). Resolves whether it was
// remembered (the file still works for this visit either way). Stops once `signal` aborts (another
// source was chosen); a write already started still lands — IndexedDB can't cancel it.
export async function rememberLocalFile(
  file: File,
  meta: { openedAt: number },
  opts: { handle?: FileSystemFileHandle; signal?: AbortSignal } = {}
): Promise<boolean> {
  const { handle, signal } = opts
  const base = {
    name: file.name,
    size: file.size,
    openedAt: meta.openedAt,
    lastModified: file.lastModified,
  }
  // Each remembered record also goes to the Recent list (the same content; its handle if it kept one)
  const write = async (content: { blob: Blob } | { text: string }): Promise<boolean> => {
    if (signal?.aborted) return false
    const plain = { ...base, ...content }
    for (const entry of handle ? [{ ...plain, handle }, plain] : [plain]) {
      if (await writeLocalSource(entry)) {
        await addRecentFile(entry)
        return true
      }
      if (signal?.aborted) return false
    }
    return false
  }
  if (await write({ blob: file })) return true
  if (signal?.aborted) return false
  const text = await file.text().catch(() => null)
  return text !== null && (await write({ text }))
}

export async function deleteLocalSource(): Promise<void> {
  await run(SOURCE_STORE, 'readwrite', (store) => store.delete(LOCAL_KEY))
}

export interface BootRead {
  local: RememberedFile | null
  site: SavedCsv | null
  // The remembered file's record exists but couldn't be read (e.g. a value too large to read back):
  // the caller forgets it, or every boot would fail on it again
  localUnreadable: boolean
}

// What boot needs, in one read-only transaction: the remembered local file, and — only when there is
// none — the saved site copy (its text isn't read or cloned when a local file wins). A remembered
// record that can't be read fails that transaction: the site copy is then read on its own, so one bad
// record never costs the saved copy too. No IndexedDB / an open that fails → nothing, no retry.
export async function readBoot(key: string): Promise<BootRead> {
  let opened = false
  let sourceRead = false
  let local: LocalSource | null = null
  let saved: (() => SavedCsv | null) | undefined
  const res = await runTx(DB, [SOURCE_STORE, CSV_STORE, META_STORE], 'readonly', (tx) => {
    opened = true
    const req = tx.objectStore(SOURCE_STORE).get(LOCAL_KEY)
    req.onsuccess = () => {
      sourceRead = true
      if (isLocalSource(req.result)) local = req.result
      else saved = requestSaved(tx, key)
    }
  })
  // (assigned in the request callback — TypeScript can't see that)
  const found = local as LocalSource | null
  const remembered = found ? toRemembered(found) : null
  if (res) return { local: remembered, site: saved ? saved() : null, localUnreadable: false }
  if (!opened || sourceRead) return { local: remembered, site: null, localUnreadable: false }
  return { local: null, site: await readCachedCsv(key), localUnreadable: true }
}

// The last local files opened (newest first): the Data panel's Recent list. A second record of what
// rememberLocalFile stored — fed only from it, never a separate way to remember a file. Capped by
// count and total size (the oldest go first); a file of the same name replaces its older entry.
// Lives in the `tvdash` database, so a reset clears it (it isn't personal data).
export const RECENT_MAX = 5
export const RECENT_MAX_BYTES = 40 * 1024 * 1024

type RecentRecord = LocalSource & { id: number }

// What the panel lists. `followable`: a handle was kept (reopened, it can be followed again)
export interface RecentFile {
  id: number
  name: string
  size: number
  openedAt: number
  followable: boolean
}

const isRecentRecord = (v: unknown): v is RecentRecord =>
  isLocalSource(v) && finiteNumber((v as { id?: unknown }).id)

const recentList = (value: unknown): RecentRecord[] =>
  Array.isArray(value) ? value.filter(isRecentRecord) : []

// Newest first, at most RECENT_MAX entries and RECENT_MAX_BYTES together (the newest is always kept)
function capRecent(list: readonly RecentRecord[]): RecentRecord[] {
  const kept: RecentRecord[] = []
  let bytes = 0
  for (const entry of list) {
    if (kept.length >= RECENT_MAX || (kept.length > 0 && bytes + entry.size > RECENT_MAX_BYTES))
      break
    kept.push(entry)
    bytes += entry.size
  }
  return kept
}

// Read, update and write the list in one transaction (two tabs adding at once can't lose an entry)
async function putRecent(entry: RecentRecord): Promise<boolean> {
  const res = await runTx(DB, RECENT_STORE, 'readwrite', (tx) => {
    const store = tx.objectStore(RECENT_STORE)
    const req = store.get(LOCAL_KEY)
    req.onsuccess = () => {
      const others = recentList(req.result).filter((r) => r.name !== entry.name)
      // A value that can't be stored (a handle that can't be cloned) throws here: abort the
      // transaction (the caller retries without the handle) instead of an uncaught error
      try {
        store.put(capRecent([entry, ...others]), LOCAL_KEY)
      } catch {
        tx.abort()
      }
    }
  })
  return res !== null
}

// Add a remembered file to the list (its handle if it can be stored, else without one)
async function addRecentFile(entry: LocalSource): Promise<void> {
  const record = { ...entry, id: entry.openedAt }
  if (await putRecent(record)) return
  if (record.handle === undefined) return
  const { id, name, size, openedAt, lastModified } = record
  const content = record.blob !== undefined ? { blob: record.blob } : { text: record.text }
  await putRecent({
    id,
    name,
    size,
    openedAt,
    ...(lastModified !== undefined && { lastModified }),
    ...content,
  })
}

export async function readRecentFiles(): Promise<RecentFile[]> {
  const value = await run<unknown>(RECENT_STORE, 'readonly', (store) => store.get(LOCAL_KEY))
  return recentList(value).map(({ id, name, size, openedAt, handle }) => ({
    id,
    name,
    size,
    openedAt,
    followable: handle !== undefined,
  }))
}

// One entry of the list, as the parser's input (+ its handle), or null when it's gone
export async function readRecentFile(id: number): Promise<RememberedFile | null> {
  const value = await run<unknown>(RECENT_STORE, 'readonly', (store) => store.get(LOCAL_KEY))
  const entry = recentList(value).find((r) => r.id === id)
  return entry ? toRemembered(entry) : null
}
