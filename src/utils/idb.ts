// Shared IndexedDB plumbing for csvCache.ts and notesStore.ts. Every call degrades to "unavailable"
// (null) — blocked, missing or hanging IndexedDB (private modes, storage pressure) never throws.

// Some browsers leave `open` pending forever (blocked / private mode) — give up after this, unless
// the database asks for longer (`openTimeoutMs`)
const OPEN_TIMEOUT_MS = 1000

export interface IdbSpec {
  name: string
  version: number
  // Object stores created on upgrade (out-of-line keys)
  stores: readonly string[]
  // How long an open may take before the database counts as unavailable (default OPEN_TIMEOUT_MS)
  openTimeoutMs?: number
}

function openIdb({
  name,
  version,
  stores,
  openTimeoutMs = OPEN_TIMEOUT_MS,
}: IdbSpec): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    let settled = false
    const done = (db: IDBDatabase | null) => {
      if (settled) {
        db?.close()
        return
      }
      settled = true
      clearTimeout(timer)
      resolve(db)
    }
    const timer = setTimeout(() => done(null), openTimeoutMs)
    try {
      const idb = globalThis.indexedDB
      if (!idb) return done(null)
      const req = idb.open(name, version)
      req.onupgradeneeded = () => {
        for (const store of stores) {
          if (!req.result.objectStoreNames.contains(store)) req.result.createObjectStore(store)
        }
      }
      req.onsuccess = () => done(req.result)
      req.onerror = () => done(null)
      req.onblocked = () => done(null)
    } catch {
      done(null)
    }
  })
}

export type TxResult<T> = { ok: true; result: T | null } | null

// One transaction over one or several stores; `op` gets the transaction and may issue several
// requests. Resolves { ok, result } (the returned request's result, null without one) once the
// transaction completed, or null when anything failed. The database is closed afterwards — an open
// connection would block resetSettings' deleteDatabase.
export async function runTx<T>(
  spec: IdbSpec,
  stores: string | readonly string[],
  mode: IDBTransactionMode,
  op: (tx: IDBTransaction) => IDBRequest<T> | void
): Promise<TxResult<T>> {
  const db = await openIdb(spec)
  if (!db) return null
  try {
    return await new Promise((resolve) => {
      try {
        const tx = db.transaction(typeof stores === 'string' ? stores : [...stores], mode)
        const req = op(tx)
        tx.oncomplete = () => resolve({ ok: true, result: req ? (req.result ?? null) : null })
        tx.onerror = () => resolve(null)
        tx.onabort = () => resolve(null)
      } catch {
        resolve(null)
      }
    })
  } finally {
    db.close()
  }
}
