import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { IDBFactory, IDBObjectStore as FakeObjectStore } from 'fake-indexeddb'
import {
  confirmCachedCsv,
  deleteCachedCsv,
  deleteLocalSource,
  readBoot,
  readCachedCsv,
  readLocalSource,
  readRecentFile,
  readRecentFiles,
  rememberLocalFile,
  RECENT_MAX,
  RECENT_MAX_BYTES,
  writeCachedCsv,
  writeLocalSource,
  type CachedCsv,
  type LocalSource,
} from './csvCache'
import { CSV_DB_NAME, resetSettings } from './settings'
import { runTx } from './idb'

const entry = (text: string): CachedCsv => ({
  text,
  savedAt: 1_700_000_000_000,
  etag: '"v1"',
  lastModified: null,
})
// As read back: plus when its text was written
const asRead = (e: CachedCsv) => ({ ...e, textSavedAt: e.savedAt })
// A stored text record as read back: its content as the parser's input
const asRemembered = ({ text, blob, ...rest }: LocalSource) => ({ ...rest, content: blob ?? text })

// Raw records, straight from IndexedDB (no merging / validation), through the same plumbing
const RAW_DB = { name: CSV_DB_NAME, version: 4, stores: ['csv', 'source', 'csvMeta', 'recent'] }
const rawRecord = async (store: string, key: string): Promise<unknown> =>
  (await runTx(RAW_DB, store, 'readonly', (tx) => tx.objectStore(store).get(key)))?.result ??
  undefined
const rawPut = async (store: string, key: string, value: unknown): Promise<void> => {
  await runTx(RAW_DB, store, 'readwrite', (tx) => tx.objectStore(store).put(value, key))
}

// An old-layout database at `version` with these stores + records
function oldDatabase(version: number, records: Record<string, [string, unknown][]>): Promise<void> {
  return new Promise((resolve) => {
    const req = indexedDB.open(CSV_DB_NAME, version)
    req.onupgradeneeded = () => {
      for (const [store, entries] of Object.entries(records)) {
        const os = req.result.createObjectStore(store)
        entries.forEach(([key, value]) => os.put(value, key))
      }
    }
    req.onsuccess = () => {
      req.result.close()
      resolve()
    }
  })
}

beforeEach(() => {
  // A fresh in-memory IndexedDB per test
  vi.stubGlobal('indexedDB', new IDBFactory())
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('csvCache', () => {
  it('round-trips an entry per key', async () => {
    expect(await writeCachedCsv('/tv_series.csv', entry('a'))).toBe(true)
    await writeCachedCsv('/tv_series.csv', entry('a'))
    await writeCachedCsv('/sub/tv_series.csv', entry('b'))
    expect(await readCachedCsv('/tv_series.csv')).toEqual(asRead(entry('a')))
    expect((await readCachedCsv('/sub/tv_series.csv'))?.text).toBe('b')
    expect(await readCachedCsv('/other.csv')).toBeNull()
  })

  it('overwrites and deletes', async () => {
    await writeCachedCsv('k', entry('a'))
    await writeCachedCsv('k', entry('b'))
    expect((await readCachedCsv('k'))?.text).toBe('b')
    await deleteCachedCsv('k')
    expect(await readCachedCsv('k')).toBeNull()
  })

  it('ignores a malformed stored value', async () => {
    await writeCachedCsv('k', { text: 1 } as unknown as CachedCsv)
    expect(await readCachedCsv('k')).toBeNull()
  })

  it('is a no-op without IndexedDB', async () => {
    vi.stubGlobal('indexedDB', undefined)
    expect(await writeCachedCsv('k', entry('a'))).toBe(false)
    expect(await readCachedCsv('k')).toBeNull()
  })

  it('never throws when IndexedDB throws', async () => {
    vi.stubGlobal('indexedDB', {
      open: () => {
        throw new Error('SecurityError')
      },
    })
    expect(await readCachedCsv('k')).toBeNull()
  })

  it('gives up on an open that never settles', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('indexedDB', { open: () => ({}) })
    const pending = readCachedCsv('k')
    await vi.advanceTimersByTimeAsync(1000)
    expect(await pending).toBeNull()
  })

  it('a confirmation moves savedAt / validators without rewriting the text', async () => {
    await writeCachedCsv('k', entry('a'))
    const textSavedAt = entry('a').savedAt
    await confirmCachedCsv('k', {
      textSavedAt,
      savedAt: textSavedAt + 5,
      etag: '"v2"',
      lastModified: 'D',
    })
    expect(await readCachedCsv('k')).toEqual({
      text: 'a',
      savedAt: textSavedAt + 5,
      etag: '"v2"',
      lastModified: 'D',
      textSavedAt,
    })
    // The stored text entry itself is untouched
    expect(await rawRecord('csv', 'k')).toEqual(entry('a'))
  })

  it("a confirmation of another text is ignored: the text's own fields are used", async () => {
    await writeCachedCsv('k', entry('a'))
    await confirmCachedCsv('k', { textSavedAt: 1, savedAt: 9, etag: '"other"', lastModified: null })
    expect(await readCachedCsv('k')).toEqual(asRead(entry('a')))
  })

  it('a new text replaces the confirmation too; delete removes both', async () => {
    await writeCachedCsv('k', entry('a'))
    await confirmCachedCsv('k', {
      textSavedAt: entry('a').savedAt,
      savedAt: 2e12,
      etag: null,
      lastModified: null,
    })
    const next = { text: 'b', savedAt: 2_000_000_000_000, etag: '"v3"', lastModified: null }
    await writeCachedCsv('k', next)
    expect(await readCachedCsv('k')).toEqual(asRead(next))
    await deleteCachedCsv('k')
    expect(await rawRecord('csv', 'k')).toBeUndefined()
    expect(await rawRecord('csvMeta', 'k')).toBeUndefined()
  })

  it('upgrading a v2 database keeps the saved copy and the remembered file', async () => {
    await oldDatabase(2, {
      csv: [['k', entry('old')]],
      source: [['local', { name: 'mine.csv', size: 3, openedAt: 1, text: 'abc' }]],
    })
    expect(await readCachedCsv('k')).toEqual(asRead(entry('old')))
    expect(await readLocalSource()).toMatchObject({ name: 'mine.csv' })
  })

  it('resetSettings deletes the database', async () => {
    await writeCachedCsv('k', entry('a'))
    const deleteDatabase = vi.spyOn(globalThis.indexedDB, 'deleteDatabase')
    resetSettings()
    expect(deleteDatabase).toHaveBeenCalledWith(CSV_DB_NAME)
    expect(await readCachedCsv('k')).toBeNull()
  })
})

describe('local source store', () => {
  const local = { name: 'mine.csv', size: 12, openedAt: 5, text: 'TV ID,Name' }

  it('round-trips, deletes, and reports a failed write', async () => {
    expect(await writeLocalSource(local)).toBe(true)
    expect(await readLocalSource()).toEqual(asRemembered(local))
    await deleteLocalSource()
    expect(await readLocalSource()).toBeNull()
    vi.stubGlobal('indexedDB', undefined)
    expect(await writeLocalSource(local)).toBe(false)
  })

  it('upgrading a v1 database keeps the saved CSV copy', async () => {
    // A v1 database as 0.4.69 created it: only the `csv` store
    await new Promise<void>((resolve) => {
      const req = indexedDB.open(CSV_DB_NAME, 1)
      req.onupgradeneeded = () => req.result.createObjectStore('csv').put(entry('old'), 'k')
      req.onsuccess = () => {
        req.result.close()
        resolve()
      }
    })
    expect((await readCachedCsv('k'))?.text).toBe('old')
    expect(await writeLocalSource(local)).toBe(true)
  })
})

describe('local source with a file handle (v0.4.75)', () => {
  const local = { name: 'mine.csv', size: 12, openedAt: 5, text: 'TV ID,Name', lastModified: 77 }

  it('keeps lastModified; old entries without it still read', async () => {
    expect(await writeLocalSource(local)).toBe(true)
    expect(await readLocalSource()).toEqual(asRemembered(local))
    const old = { name: local.name, size: local.size, openedAt: local.openedAt, text: local.text }
    expect(await writeLocalSource(old)).toBe(true)
    expect(await readLocalSource()).toEqual(asRemembered(old))
  })

  it('a handle that cannot be cloned is refused (the caller retries without it)', async () => {
    const handle = {
      kind: 'file',
      name: 'mine.csv',
      getFile: () => Promise.resolve(new File([], 'mine.csv')),
    } as unknown as FileSystemFileHandle
    expect(await writeLocalSource({ ...local, handle })).toBe(false)
  })
})

describe('readBoot (one transaction)', () => {
  const local = { name: 'mine.csv', size: 12, openedAt: 5, text: 'TV ID,Name' }

  it('without a remembered file: the saved site copy (with its confirmation)', async () => {
    await writeCachedCsv('k', entry('a'))
    expect(await readBoot('k')).toEqual({
      local: null,
      site: asRead(entry('a')),
      localUnreadable: false,
    })
  })

  it("with a remembered file: the file, and the site copy isn't read", async () => {
    await writeCachedCsv('k', entry('a'))
    await writeLocalSource(local)
    const get = vi.spyOn(FakeObjectStore.prototype, 'get')
    expect(await readBoot('k')).toEqual({
      local: asRemembered(local),
      site: null,
      localUnreadable: false,
    })
    // Only the source record was read — no site text cloned
    expect(get).toHaveBeenCalledOnce()
  })

  it("a remembered record that can't be read: the site copy is read on its own, and it's reported", async () => {
    await writeCachedCsv('k', entry('a'))
    await writeLocalSource(local)
    // The first get is the remembered file's — as Chrome fails a value too large to read back
    vi.spyOn(FakeObjectStore.prototype, 'get').mockImplementationOnce(() => {
      throw new DOMException('Failed to read large IndexedDB value', 'UnknownError')
    })
    expect(await readBoot('k')).toEqual({
      local: null,
      site: asRead(entry('a')),
      localUnreadable: true,
    })
  })

  it('a malformed remembered entry counts as none', async () => {
    await writeCachedCsv('k', entry('a'))
    await rawPut('source', 'local', { name: 'no text' })
    expect(await readBoot('k')).toEqual({
      local: null,
      site: asRead(entry('a')),
      localUnreadable: false,
    })
  })

  it('no / throwing / hanging IndexedDB → nothing', async () => {
    vi.stubGlobal('indexedDB', undefined)
    expect(await readBoot('k')).toEqual({ local: null, site: null, localUnreadable: false })
    vi.stubGlobal('indexedDB', {
      open: () => {
        throw new Error('SecurityError')
      },
    })
    expect(await readBoot('k')).toEqual({ local: null, site: null, localUnreadable: false })
    vi.useFakeTimers()
    vi.stubGlobal('indexedDB', { open: () => ({}) })
    const pending = readBoot('k')
    await vi.advanceTimersByTimeAsync(1000)
    expect(await pending).toEqual({ local: null, site: null, localUnreadable: false })
  })
})

describe('remembered file as a Blob (v0.4.94)', () => {
  const base = { name: 'mine.csv', size: 3, openedAt: 5 }

  it('round-trips the Blob (no text field)', async () => {
    expect(await writeLocalSource({ ...base, blob: new Blob(['abc']) })).toBe(true)
    const read = await readLocalSource()
    expect(typeof read?.content).not.toBe('string')
    expect(await (read?.content as Blob).text()).toBe('abc')
  })

  it('an older entry with text still reads', async () => {
    await rawPut('source', 'local', { ...base, text: 'abc' })
    expect(await readLocalSource()).toEqual({ ...base, content: 'abc' })
  })

  it('an entry with both, or neither, is not a remembered file', async () => {
    await rawPut('source', 'local', { ...base, text: 'abc', blob: new Blob(['abc']) })
    expect(await readLocalSource()).toBeNull()
    await rawPut('source', 'local', base)
    expect(await readLocalSource()).toBeNull()
  })

  it("a 'blob' that can't be stored is refused (the caller then stores the text)", async () => {
    const notCloneable = { size: 3, text: () => Promise.resolve('abc') } as unknown as Blob
    expect(await writeLocalSource({ ...base, blob: notCloneable })).toBe(false)
  })
})

describe('rememberLocalFile (the fallbacks)', () => {
  const file = () => new File(['TV ID,Name'], 'mine.csv', { type: 'text/csv', lastModified: 77 })
  // Not structured-cloneable (a function property) — as a handle some private modes can't store
  const badHandle = {
    kind: 'file',
    name: 'mine.csv',
    getFile: () => Promise.resolve(file()),
  } as unknown as FileSystemFileHandle

  it('stores the File itself as a Blob', async () => {
    expect(await rememberLocalFile(file(), { openedAt: 5 })).toBe(true)
    const read = await readLocalSource()
    expect(read).toMatchObject({ name: 'mine.csv', size: 10, openedAt: 5, lastModified: 77 })
    expect(await (read?.content as Blob).text()).toBe('TV ID,Name')
  })

  it("a handle that can't be stored: remembered without it", async () => {
    expect(await rememberLocalFile(file(), { openedAt: 5 }, { handle: badHandle })).toBe(true)
    expect((await readLocalSource())?.handle).toBeUndefined()
  })

  it("a Blob that can't be stored: the text is stored instead", async () => {
    // A File-like whose Blob can't be cloned, but whose text can be read
    const notCloneable = {
      name: 'mine.csv',
      size: 3,
      lastModified: 1,
      text: () => Promise.resolve('abc'),
    } as unknown as File
    expect(await rememberLocalFile(notCloneable, { openedAt: 5 })).toBe(true)
    expect((await readLocalSource())?.content).toBe('abc')
  })

  it('tries Blob + handle, Blob, text + handle, text — in that order', async () => {
    const notCloneable = {
      name: 'mine.csv',
      size: 3,
      lastModified: 1,
      text: () => Promise.resolve('abc'),
    } as unknown as File
    const put = vi.spyOn(FakeObjectStore.prototype, 'put')
    expect(await rememberLocalFile(notCloneable, { openedAt: 5 }, { handle: badHandle })).toBe(true)
    // (the Recent list's puts are arrays: not the remembered record)
    const shapes = put.mock.calls
      .filter(([v]) => !Array.isArray(v))
      .map(([v]) => {
        const e = v as Record<string, unknown>
        return `${'blob' in e ? 'blob' : 'text'}${'handle' in e ? '+handle' : ''}`
      })
    expect(shapes).toEqual(['blob+handle', 'blob', 'text+handle', 'text'])
  })

  it('an aborted signal writes nothing', async () => {
    const ctrl = new AbortController()
    ctrl.abort()
    expect(await rememberLocalFile(file(), { openedAt: 5 }, { signal: ctrl.signal })).toBe(false)
    expect(await readLocalSource()).toBeNull()
  })

  it('nothing can be stored → false', async () => {
    vi.stubGlobal('indexedDB', undefined)
    expect(await rememberLocalFile(file(), { openedAt: 5 })).toBe(false)
  })
})

describe('Recent list (fed by rememberLocalFile)', () => {
  const fileOf = (name: string, text = 'TV ID,Name', lastModified = 1) =>
    new File([text], name, { type: 'text/csv', lastModified })

  it('every remembered file is listed, newest first; the same name replaces its entry', async () => {
    await rememberLocalFile(fileOf('a.csv'), { openedAt: 1 })
    await rememberLocalFile(fileOf('b.csv'), { openedAt: 2 })
    await rememberLocalFile(fileOf('a.csv', 'TV ID,Name,X'), { openedAt: 3 })
    expect(await readRecentFiles()).toEqual([
      { id: 3, name: 'a.csv', size: 12, openedAt: 3, followable: false },
      { id: 2, name: 'b.csv', size: 10, openedAt: 2, followable: false },
    ])
    const back = await readRecentFile(3)
    expect(back).toMatchObject({ name: 'a.csv', lastModified: 1 })
    expect(await (back?.content as Blob).text()).toBe('TV ID,Name,X')
    expect(await readRecentFile(99)).toBeNull()
  })

  it(`keeps at most ${RECENT_MAX} entries`, async () => {
    for (let i = 1; i <= RECENT_MAX + 2; i++)
      await rememberLocalFile(fileOf(`f${i}.csv`), { openedAt: i })
    const list = await readRecentFiles()
    expect(list.map((f) => f.name)).toEqual(
      Array.from({ length: RECENT_MAX }, (_, i) => `f${RECENT_MAX + 2 - i}.csv`)
    )
  })

  it('drops the oldest entries past the size cap (the newest always stays)', async () => {
    // Size is what the record says: two files that together pass the cap
    const big = (name: string) =>
      ({
        name,
        size: RECENT_MAX_BYTES - 1,
        lastModified: 1,
        type: 'text/csv',
        text: () => Promise.resolve('x'),
      }) as unknown as File
    await rememberLocalFile(big('old.csv'), { openedAt: 1 })
    await rememberLocalFile(big('new.csv'), { openedAt: 2 })
    expect((await readRecentFiles()).map((f) => f.name)).toEqual(['new.csv'])
  })

  it("a handle that can't be stored: listed without it (not followable)", async () => {
    const badHandle = {
      kind: 'file',
      name: 'a.csv',
      getFile: () => Promise.resolve(fileOf('a.csv')),
    } as unknown as FileSystemFileHandle
    await rememberLocalFile(fileOf('a.csv'), { openedAt: 1 }, { handle: badHandle })
    expect(await readRecentFiles()).toEqual([
      { id: 1, name: 'a.csv', size: 10, openedAt: 1, followable: false },
    ])
  })

  it('forgetting the remembered file keeps the list; a reset clears it', async () => {
    await rememberLocalFile(fileOf('a.csv'), { openedAt: 1 })
    await deleteLocalSource()
    expect(await readRecentFiles()).toHaveLength(1)
    resetSettings()
    expect(await readRecentFiles()).toEqual([])
  })
})
