// @vitest-environment jsdom
// The remembered local file's writes and deletes must run in order: "Use the site's data" right after
// opening a file must not be undone by the file's save landing after the delete. fake-indexeddb
// finishes a put too quickly to show a reordering, so here the put is held until the delete has been
// queued — without the write queue in useTvDataSource the delete would run first and this test fails.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { IDBFactory } from 'fake-indexeddb'
import { VALID_CSV, VALID_ROW, csv, withId } from '../utils/parseSeriesCsv.fixture'

// The held put: released by the test
const held = vi.hoisted(() => ({ release: null as null | (() => void) }))

vi.mock('../utils/csvCache', async importOriginal => {
  const actual = await importOriginal<typeof import('../utils/csvCache')>()
  return {
    ...actual,
    writeLocalSource: vi.fn(async (entry: Parameters<typeof actual.writeLocalSource>[0]) => {
      await new Promise<void>(r => { held.release = r })
      return actual.writeLocalSource(entry)
    }),
  }
})

import { useTvDataSource } from './useTvDataSource'
import { readLocalSource } from '../utils/csvCache'

afterEach(() => {
  vi.unstubAllGlobals()
  held.release = null
})

describe('remembered local file write order', () => {
  it('"Use the site\'s data" while the file\'s save is still pending leaves nothing remembered', async () => {
    vi.stubGlobal('indexedDB', new IDBFactory())
    const ok = { ok: true, status: 200, statusText: 'OK', text: () => Promise.resolve(VALID_CSV) }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok))
    const { result } = renderHook(() => useTvDataSource())
    await waitFor(() => expect(result.current.status).toBe('ready'))

    const text = csv(VALID_ROW, withId('2'))
    const file = { name: 'mine.csv', type: 'text/csv', size: text.length, text: () => Promise.resolve(text) } as unknown as File
    let pending!: ReturnType<typeof result.current.openFile>
    act(() => { pending = result.current.openFile(file) })
    // The data is published and the save is waiting on the held put
    await waitFor(() => expect(held.release).not.toBeNull())
    expect(result.current.source).toMatchObject({ kind: 'local' })

    act(() => result.current.switchToSiteData())
    // Give an unqueued delete every chance to run before the put
    await act(async () => { await new Promise(r => setTimeout(r, 20)) })
    await act(async () => { held.release!(); await pending })
    await act(async () => { await new Promise(r => setTimeout(r, 20)) })

    expect(await readLocalSource()).toBeNull()
  })
})
