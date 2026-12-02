import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { deleteCachedCsv, deleteLocalSource, readCachedCsv, readLocalSource, writeCachedCsv, writeLocalSource, type CachedCsv } from './csvCache'
import { CSV_DB_NAME, resetSettings } from './settings'

const entry = (text: string): CachedCsv => ({ text, savedAt: 1_700_000_000_000, etag: '"v1"', lastModified: null })

beforeEach(() => {
  // A fresh in-memory IndexedDB per test
  vi.stubGlobal('indexedDB', new IDBFactory())
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('csvCache', () => {
  it('round-trips an entry per key', async () => {
    await writeCachedCsv('/tv_series.csv', entry('a'))
    await writeCachedCsv('/sub/tv_series.csv', entry('b'))
    expect(await readCachedCsv('/tv_series.csv')).toEqual(entry('a'))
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
    await expect(writeCachedCsv('k', entry('a'))).resolves.toBeUndefined()
    expect(await readCachedCsv('k')).toBeNull()
  })

  it('never throws when IndexedDB throws', async () => {
    vi.stubGlobal('indexedDB', { open: () => { throw new Error('SecurityError') } })
    expect(await readCachedCsv('k')).toBeNull()
  })

  it('gives up on an open that never settles', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('indexedDB', { open: () => ({}) })
    const pending = readCachedCsv('k')
    await vi.advanceTimersByTimeAsync(1000)
    expect(await pending).toBeNull()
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
    expect(await readLocalSource()).toEqual(local)
    await deleteLocalSource()
    expect(await readLocalSource()).toBeNull()
    vi.stubGlobal('indexedDB', undefined)
    expect(await writeLocalSource(local)).toBe(false)
  })

  it('upgrading a v1 database keeps the saved CSV copy', async () => {
    // A v1 database as 0.4.69 created it: only the `csv` store
    await new Promise<void>(resolve => {
      const req = indexedDB.open(CSV_DB_NAME, 1)
      req.onupgradeneeded = () => req.result.createObjectStore('csv').put(entry('old'), 'k')
      req.onsuccess = () => { req.result.close(); resolve() }
    })
    expect((await readCachedCsv('k'))?.text).toBe('old')
    expect(await writeLocalSource(local)).toBe(true)
  })
})

describe('local source with a file handle (v0.4.75)', () => {
  const local = { name: 'mine.csv', size: 12, openedAt: 5, text: 'TV ID,Name', lastModified: 77 }

  it('keeps lastModified; old entries without it still read', async () => {
    expect(await writeLocalSource(local)).toBe(true)
    expect(await readLocalSource()).toEqual(local)
    const old = { name: local.name, size: local.size, openedAt: local.openedAt, text: local.text }
    expect(await writeLocalSource(old)).toBe(true)
    expect(await readLocalSource()).toEqual(old)
  })

  it('a handle that cannot be cloned is refused (the caller retries without it)', async () => {
    const handle = { kind: 'file', name: 'mine.csv', getFile: () => Promise.resolve(new File([], 'mine.csv')) } as unknown as FileSystemFileHandle
    expect(await writeLocalSource({ ...local, handle })).toBe(false)
  })
})
