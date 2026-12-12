// @vitest-environment jsdom
// The store's transition log (storeLog.ts) as the Data panel copies it: actions are logged with
// their outcome, and the text never carries show data, titles, TV IDs or file names
import { it, expect, vi, afterEach, beforeEach } from 'vitest'
import { VALID_ROW, csv, withId } from '../utils/parseSeriesCsv.fixture'
import { fakeResponse, stubFetch } from '../utils/csvFetch.fixture'
import { withIdb } from './tvDataStore.fixture'
import { createTvDataStore, type TestableTvDataStore } from './tvDataStore'

let store: TestableTvDataStore
beforeEach(() => {
  store = createTvDataStore()
})

afterEach(() => {
  store.dispose()
  vi.unstubAllGlobals()
})

// A distinctive title / TV ID, to look for in the copied text
const SECRET_ROW = withId('48213', VALID_ROW.replace('Breaking Bad', 'Zyxwv Secret Title'))
const file = (text: string, name: string) =>
  ({
    name,
    type: 'text/csv',
    size: text.length,
    text: () => Promise.resolve(text),
  }) as unknown as File

it('boot, refresh and an opened file are logged; the text names no file, show or TV ID', async () => {
  withIdb()
  vi.stubGlobal('BroadcastChannel', undefined)
  stubFetch(fakeResponse(csv(SECRET_ROW)), fakeResponse(csv(SECRET_ROW)))
  store.start()
  await vi.waitFor(() => expect(store.getSnapshot().status).toBe('ready'))
  await store.getSnapshot().refresh()
  const opened = await store
    .getSnapshot()
    .openFile(file(csv(SECRET_ROW, VALID_ROW), 'my-shows.csv'))
  expect(opened.status).toBe('opened')
  await store.whenIdle()

  const text = store.getSnapshot().diagnostics()
  expect(text).toMatch(/^TV Dashboard \d+\.\d+\.\d+/)
  expect(text).toContain('Source: local.csv/ready')
  expect(text).toMatch(/boot:site · done/)
  expect(text).toMatch(/publish:network · published/)
  expect(text).toMatch(/refresh · ok/)
  expect(text).toMatch(/open · opened · \d+ ms/)
  expect(text).toMatch(/publish:local · replaced/)
  for (const secret of ['my-shows', 'Zyxwv', 'Secret Title', '48213', 'Breaking Bad'])
    expect(text).not.toContain(secret)
})

it('a failed full load logs its stage, not its message', async () => {
  withIdb()
  vi.stubGlobal('BroadcastChannel', undefined)
  stubFetch(fakeResponse('nope', { status: 404 }))
  store.start()
  await vi.waitFor(() => expect(store.getSnapshot().status).toBe('error'), { timeout: 10_000 })
  const text = store.getSnapshot().diagnostics()
  expect(text).toMatch(/load · failed:http/)
  expect(text).not.toContain('Not Found')
})

it('a failed refresh is logged once, as failed, with its duration', async () => {
  withIdb()
  vi.stubGlobal('BroadcastChannel', undefined)
  stubFetch(fakeResponse(csv(VALID_ROW)), fakeResponse('nope', { status: 500 }))
  store.start()
  await vi.waitFor(() => expect(store.getSnapshot().status).toBe('ready'))
  expect(await store.getSnapshot().refresh()).toBe(false)
  await store.whenIdle()
  const steps = store
    .getSnapshot()
    .diagnostics()
    .split('\n')
    .filter((line) => line.includes('refresh ·'))
  expect(steps).toHaveLength(1)
  expect(steps[0]).toMatch(/refresh · failed · \d+ ms/)
})
