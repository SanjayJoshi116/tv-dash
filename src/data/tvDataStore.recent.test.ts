// @vitest-environment jsdom
// A Recent entry with a kept handle (File System Access): reopened from disk and followed when read
// access is granted again, else the stored copy waiting for Reconnect. fake-indexeddb can't store a
// handle with methods, so the entry is served by a mocked readRecentFile.
import { it, expect, vi, afterEach } from 'vitest'
import { File as NodeFile } from 'node:buffer'
import { VALID_CSV, VALID_ROW, csv, withId } from '../utils/parseSeriesCsv.fixture'
import { fakeResponse, stubFetch } from '../utils/csvFetch.fixture'
import { rowsOf, withIdb } from './tvDataStore.fixture'
import type { RememberedFile } from '../utils/csvCache'

const recent = vi.hoisted(() => ({ entry: null as RememberedFile | null }))

vi.mock('../utils/csvCache', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../utils/csvCache')>()
  return { ...actual, readRecentFile: vi.fn(async () => recent.entry) }
})

import { createTvDataStore } from './tvDataStore'

const store = createTvDataStore()

afterEach(() => {
  store.dispose()
  vi.unstubAllGlobals()
})

const TWO = csv(VALID_ROW, withId('2'))
const THREE = csv(VALID_ROW, withId('2'), withId('3'))

it('granted → the file on disk, followed; refused → the stored copy, waiting for Reconnect', async () => {
  withIdb()
  vi.stubGlobal('BroadcastChannel', undefined)
  stubFetch(fakeResponse(VALID_CSV))
  store.start()
  await vi.waitFor(() => expect(store.getSnapshot().status).toBe('ready'))
  let permission: PermissionState = 'granted'
  const requestPermission = vi.fn(async () => permission)
  const handle = {
    kind: 'file',
    name: 'mine.csv',
    getFile: async () =>
      new NodeFile([THREE], 'mine.csv', { type: 'text/csv', lastModified: 2 }) as unknown as File,
    queryPermission: async () => permission,
    requestPermission,
  } as unknown as FileSystemFileHandle
  // The stored copy is the older text
  recent.entry = {
    name: 'mine.csv',
    size: TWO.length,
    openedAt: 5,
    lastModified: 1,
    content: TWO,
    handle,
  }

  await store.getSnapshot().openRecent(5)
  expect(requestPermission).toHaveBeenCalledOnce()
  expect(store.getSnapshot().source).toMatchObject({ name: 'mine.csv', phase: 'following' })
  expect(rowsOf(store.getSnapshot())).toHaveLength(3)

  permission = 'prompt'
  await store.getSnapshot().openRecent(5)
  expect(store.getSnapshot().source).toMatchObject({
    name: 'mine.csv',
    phase: 'needs-permission',
  })
  expect(rowsOf(store.getSnapshot())).toHaveLength(2)
})
