import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { clearNotes, readAllNotes, writeNote, writeNotes } from './notesStore'
import { NOTES_DB_NAME, resetSettings } from './settings'

beforeEach(() => vi.stubGlobal('indexedDB', new IDBFactory()))
afterEach(() => vi.unstubAllGlobals())

describe('notesStore', () => {
  it('round-trips, deletes and clears', async () => {
    expect(await readAllNotes()).toEqual({})
    expect(await writeNote(1, { text: 'one', updatedAt: 5 })).toBe(true)
    expect(await writeNote(22, { text: 'two', updatedAt: 6 })).toBe(true)
    expect(await readAllNotes()).toEqual({
      '1': { text: 'one', updatedAt: 5 },
      '22': { text: 'two', updatedAt: 6 },
    })
    expect(await writeNote(1, null)).toBe(true)
    expect(Object.keys((await readAllNotes())!)).toEqual(['22'])
    expect(await clearNotes()).toBe(true)
    expect(await readAllNotes()).toEqual({})
  })

  it('skips malformed records and non-canonical keys', async () => {
    await new Promise<void>((resolve) => {
      const req = indexedDB.open(NOTES_DB_NAME, 1)
      req.onupgradeneeded = () => {
        const store = req.result.createObjectStore('notes')
        store.put({ text: 'ok', updatedAt: 1 }, '3')
        store.put({ text: 5, updatedAt: 1 }, '4')
        store.put({ text: 'x', updatedAt: 1 }, 'constructor')
        store.put({ text: '   ', updatedAt: 1 }, '6')
      }
      req.onsuccess = () => {
        req.result.close()
        resolve()
      }
    })
    expect(await readAllNotes()).toEqual({ '3': { text: 'ok', updatedAt: 1 } })
  })

  it('unavailable IndexedDB → null / false, never throws', async () => {
    vi.stubGlobal('indexedDB', undefined)
    expect(await readAllNotes()).toBeNull()
    expect(await writeNote(1, { text: 'a', updatedAt: 1 })).toBe(false)
    vi.stubGlobal('indexedDB', {
      open: () => {
        throw new Error('blocked')
      },
    })
    expect(await readAllNotes()).toBeNull()
  })

  it('resetSettings leaves the notes database alone', async () => {
    await writeNote(1, { text: 'keep', updatedAt: 1 })
    const deleteDatabase = vi.spyOn(globalThis.indexedDB, 'deleteDatabase')
    resetSettings()
    expect(deleteDatabase).not.toHaveBeenCalledWith(NOTES_DB_NAME)
    expect((await readAllNotes())?.['1']?.text).toBe('keep')
  })

  it('writes several notes (and deletions) in one batch', async () => {
    await writeNote(9, { text: 'old', updatedAt: 1 })
    expect(
      await writeNotes([
        [1, { text: 'a', updatedAt: 2 }],
        [2, { text: 'b', updatedAt: 3 }],
        [9, null],
      ])
    ).toBe(true)
    expect(await readAllNotes()).toEqual({
      '1': { text: 'a', updatedAt: 2 },
      '2': { text: 'b', updatedAt: 3 },
    })
    expect(await writeNotes([])).toBe(true)
  })
})
