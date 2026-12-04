// @vitest-environment jsdom
// The remembered local file's writes and deletes must run in order: "Use the site's data" right after
// opening a file must not be undone by the file's save landing after the delete. fake-indexeddb
// finishes a put too quickly to show a reordering, so here the put is held until the delete has been
// queued — without the store's write queue the delete would run first and this test fails.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { VALID_CSV, VALID_ROW, csv, withId } from '../utils/parseSeriesCsv.fixture'
import { fakeResponse } from '../utils/csvFetch.fixture'

// The held put: released by the test
const held = vi.hoisted(() => ({ release: null as null | (() => void) }))

vi.mock('../utils/csvCache', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../utils/csvCache')>()
  return {
    ...actual,
    rememberLocalFile: vi.fn(async (...args: Parameters<typeof actual.rememberLocalFile>) => {
      await new Promise<void>((r) => {
        held.release = r
      })
      return actual.rememberLocalFile(...args)
    }),
  }
})

import { createTvDataStore } from './tvDataStore'
import { readLocalSource } from '../utils/csvCache'

// Gives an unqueued delete every chance to overtake the held put (deliberately a real wait)
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms))

afterEach(() => {
  vi.unstubAllGlobals()
  held.release = null
})

describe('remembered local file write order', () => {
  it('"Use the site\'s data" while the file\'s save is still pending leaves nothing remembered', async () => {
    vi.stubGlobal('indexedDB', new IDBFactory())
    // Every request answers (the switch back loads the site again)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fakeResponse(VALID_CSV)))
    const store = createTvDataStore()
    store.start()
    await vi.waitFor(() => expect(store.getSnapshot().status).toBe('ready'))

    const text = csv(VALID_ROW, withId('2'))
    const file = {
      name: 'mine.csv',
      type: 'text/csv',
      size: text.length,
      text: () => Promise.resolve(text),
    } as unknown as File
    const pending = store.getSnapshot().openFile(file)
    // The data is published and the save is waiting on the held put
    await vi.waitFor(() => expect(held.release).not.toBeNull())
    expect(store.getSnapshot().source).toMatchObject({ kind: 'local' })

    store.getSnapshot().switchToSiteData()
    // Give an unqueued delete every chance to run before the put
    await pause(20)
    held.release!()
    await pending
    await store.whenIdle()

    expect(await readLocalSource()).toBeNull()
    store.dispose()
  })
})
