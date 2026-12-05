// @vitest-environment jsdom
// Progressive first paint (v0.4.208): a big site CSV's first rows are published before its parse
// ends (status ready, `partial`), the full data replaces them as a first load (no "what changed"),
// and a parse that fails afterwards leaves the error screen with no rows
import { it, expect, vi, afterEach, beforeEach } from 'vitest'
import { fakeResponse, stubFetch } from '../utils/csvFetch.fixture'
import { fakeParseWorker, rowsCsv } from '../utils/parseWorker.fixture'
import { PARTIAL_ROWS } from '../utils/parseSeriesCsv'
import { errorOf, rowsOf, withIdb } from './tvDataStore.fixture'
import { createTvDataStore, type TestableTvDataStore } from './tvDataStore'

let store: TestableTvDataStore
beforeEach(() => {
  withIdb()
  vi.stubGlobal('BroadcastChannel', undefined)
  store = createTvDataStore()
})
afterEach(() => {
  store.dispose()
  vi.unstubAllGlobals()
})

const ROWS = PARTIAL_ROWS * 2 + 7

it('the first rows show while the parse runs; the full data replaces them as a first load', async () => {
  const w = fakeParseWorker({ progress: [], hold: true })
  vi.stubGlobal('Worker', w.Worker)
  stubFetch(fakeResponse(rowsCsv(ROWS)))
  store.start()
  await vi.waitFor(() => expect(w.created).toHaveLength(1))
  expect(store.getSnapshot().status).toBe('loading')

  // The partial rows
  w.release()
  await vi.waitFor(() => expect(rowsOf(store.getSnapshot())).toHaveLength(PARTIAL_ROWS))
  const partial = store.getSnapshot()
  expect(partial).toMatchObject({ status: 'ready', partial: true, warnings: [] })
  // Still the first load: its phase, and no refresh over it
  expect(partial.source).toEqual({ kind: 'site', phase: 'booting' })
  expect(await partial.refresh()).toBe(false)

  // The result
  w.release()
  await vi.waitFor(() => expect(rowsOf(store.getSnapshot())).toHaveLength(ROWS))
  const full = store.getSnapshot()
  expect(full.status).toBe('ready')
  expect('partial' in full && full.partial).toBeFalsy()
  expect(full.source).toEqual({ kind: 'site', phase: 'fresh' })
  expect(full.lastChange).toBeNull()
  expect(full.sinceVisit).toBeNull()
})

it('a parse that fails after the first rows showed: the error screen, no rows', async () => {
  const w = fakeParseWorker({ progress: [], hold: true })
  vi.stubGlobal('Worker', w.Worker)
  // An unclosed quote in the last record: a file-level error, found at the end
  stubFetch(fakeResponse(`${rowsCsv(ROWS)}\n"999999,broken`))
  store.start()
  await vi.waitFor(() => expect(w.created).toHaveLength(1))
  w.release()
  await vi.waitFor(() => expect(store.getSnapshot()).toMatchObject({ partial: true }))
  w.release()
  await vi.waitFor(() => expect(store.getSnapshot().status).toBe('error'))
  const s = store.getSnapshot()
  expect(errorOf(s)).toMatchObject({ kind: 'parse' })
  expect(rowsOf(s)).toEqual([])
  expect(s.source).toEqual({ kind: 'site', phase: 'failed' })
})

it('a small file is never partial', async () => {
  stubFetch(fakeResponse(rowsCsv(20)))
  store.start()
  await vi.waitFor(() => expect(store.getSnapshot().status).toBe('ready'))
  expect(store.getSnapshot()).not.toHaveProperty('partial')
})
