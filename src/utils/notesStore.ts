import { NOTES_DB_NAME } from './settings'
import { runTx, type IdbSpec } from './idb'
import { parseNotesById, type NotesById, type StoredNote } from './personal'

// Personal notes in IndexedDB (database `tvdash-notes`, one record per show, key = TV ID string).
// Its own database: resetSettings() deletes `tvdash` (the saved CSV copy) but never this — notes are
// user content. Every call degrades to "unavailable" (null / false) and never throws, like
// csvCache.ts.

const STORE = 'notes'
// A null read at start makes the visit keep notes in localStorage, showing the ones stored here as
// empty — so a busy browser gets longer to open this database than the CSV cache's default
const NOTES_OPEN_TIMEOUT_MS = 3000
const DB: IdbSpec = {
  name: NOTES_DB_NAME,
  version: 1,
  stores: [STORE],
  openTimeoutMs: NOTES_OPEN_TIMEOUT_MS,
}

// Every stored note (malformed records skipped, as parseNotesById does for any untrusted value), or
// null when IndexedDB is unavailable
export async function readAllNotes(): Promise<NotesById | null> {
  let keys: IDBValidKey[] = []
  let values: unknown[] = []
  const res = await runTx(DB, STORE, 'readonly', (tx) => {
    const store = tx.objectStore(STORE)
    const k = store.getAllKeys()
    const v = store.getAll()
    k.onsuccess = () => {
      keys = k.result
    }
    v.onsuccess = () => {
      values = v.result
    }
  })
  if (!res) return null
  const raw: Record<string, unknown> = {}
  keys.forEach((key, i) => {
    if (typeof key === 'string') raw[key] = values[i]
  })
  return parseNotesById(raw)
}

// Store (or delete, with null) several shows' notes in one transaction; false when it couldn't be written
export async function writeNotes(
  notes: readonly (readonly [tvId: number, note: StoredNote | null])[]
): Promise<boolean> {
  if (!notes.length) return true
  const res = await runTx(DB, STORE, 'readwrite', (tx) => {
    const store = tx.objectStore(STORE)
    for (const [tvId, note] of notes) {
      if (note) store.put(note, String(tvId))
      else store.delete(String(tvId))
    }
  })
  return res !== null
}

// One show's note (null = delete it)
export const writeNote = (tvId: number, note: StoredNote | null): Promise<boolean> =>
  writeNotes([[tvId, note]])

export async function clearNotes(): Promise<boolean> {
  return (await runTx(DB, STORE, 'readwrite', (tx) => tx.objectStore(STORE).clear())) !== null
}
