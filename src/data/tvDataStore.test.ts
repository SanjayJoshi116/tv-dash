// @vitest-environment jsdom
// The TV data store driven directly (no React): start(), snapshot waits, actions from the snapshot,
// dispose(). jsdom for window.location (?data=demo), navigator.onLine and the IndexedDB stub.
import { File as NodeFile } from 'node:buffer'
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { createTvDataStore, type TestableTvDataStore } from './tvDataStore'
import { VALID_CSV, VALID_ROW, csv, withId } from '../utils/parseSeriesCsv.fixture'
import { CSV_URL } from '../constants/paths'
import type { LocalRefreshResult, OpenFileResult, TvDataState } from '../context/useTvDataContext'
import { IDBObjectStore as FakeObjectStore } from 'fake-indexeddb'
import {
  confirmCachedCsv,
  readCachedCsv,
  readLocalSource,
  writeCachedCsv,
  writeLocalSource,
  deleteLocalSource,
} from '../utils/csvCache'
import {
  deferred,
  fakeResponse,
  notModified,
  requestInit,
  stubFetch,
  stubHangingFetch,
  type FakeResponse,
} from '../utils/csvFetch.fixture'
import { bigCsv, fakeParseWorker } from '../utils/parseWorker.fixture'
import { errorOf, rowsOf, withIdb } from './tvDataStore.fixture'
import { fakeFileObserver } from '../utils/fileObserver.fixture'
import { FakeChannel } from '../utils/broadcastChannel.fixture'

// Parsing rules live in parseSeriesCsv.test.ts — these cover the fetch lifecycle and the sources.

// Every store a test started, disposed after it
const started: TestableTvDataStore[] = []

// A started store; `result.current` is its snapshot now
function startStore() {
  const store = createTvDataStore()
  started.push(store)
  store.start()
  return {
    store,
    result: {
      get current(): TvDataState {
        return store.getSnapshot()
      },
    },
    dispose: () => store.dispose(),
  }
}

// Run a step (awaited when async) — the store publishes synchronously, nothing to flush
const act = async (step: () => unknown) => {
  await step()
}

// Every step the started stores began has settled (queued writes, superseded boots)
const idle = () => Promise.all(started.map((s) => s.whenIdle()))

async function renderLoaded() {
  const { result } = startStore()
  await vi.waitFor(() => expect(result.current.status).not.toBe('loading'))
  return result
}

// No other tabs unless a test sets them up (Node has a real BroadcastChannel: stores started in one
// test would hear each other)
beforeEach(() => {
  vi.stubGlobal('BroadcastChannel', undefined)
})

afterEach(() => {
  started.splice(0).forEach((s) => s.dispose())
  vi.restoreAllMocks()
  vi.unstubAllGlobals() // restoreAllMocks doesn't undo stubGlobal
  vi.useRealTimers()
})

describe('createTvDataStore', () => {
  it('starts in loading state', () => {
    stubFetch(fakeResponse(VALID_CSV))
    const { result } = startStore()
    expect(result.current.status).toBe('loading')
    expect(result.current).not.toHaveProperty('data')
  })

  it('parses CSV and sets data on success', async () => {
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    expect(result.current.status).toBe('ready')
    expect(rowsOf(result.current).map((s) => s.name)).toEqual(['Breaking Bad'])
    // CSV_URL under Vite's base — '/' in tests, as in a root deploy
    expect(fetchFn).toHaveBeenCalledWith(CSV_URL, expect.anything())
    expect(CSV_URL).toBe('/tv_series.csv')
  })

  it('classifies a 404 with an empty status text as http, without a dangling colon', async () => {
    stubFetch(fakeResponse('Not Found', { status: 404, statusText: '' }))
    const result = await renderLoaded()
    expect(errorOf(result.current)).toEqual({
      kind: 'http',
      status: 404,
      message: 'HTTP 404 Not Found',
    })
    expect(result.current).not.toHaveProperty('data')
  })

  it('classifies a server error as http with its status (after the automatic retries)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const boom = () => fakeResponse('boom', { status: 500, statusText: 'Internal Server Error' })
    stubFetch(boom(), boom(), boom())
    const { result } = startStore()
    await act(() => vi.advanceTimersByTimeAsync(4_000))
    await vi.waitFor(() => expect(result.current.status).toBe('error'))
    expect(errorOf(result.current)).toMatchObject({ kind: 'http', status: 500 })
  })

  it('classifies a rejected request as network (after the automatic retries)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    const { result } = startStore()
    await act(() => vi.advanceTimersByTimeAsync(4_000))
    await vi.waitFor(() => expect(result.current.status).toBe('error'))
    expect(errorOf(result.current)).toEqual({ kind: 'network', message: 'Failed to fetch' })
  })

  it('classifies a fatal parse error as parse', async () => {
    stubFetch(fakeResponse('ID,Title\n1,Show A'))
    const result = await renderLoaded()
    expect(errorOf(result.current)).toMatchObject({ kind: 'parse' })
    expect(errorOf(result.current)!.message).toContain('CSV missing required columns')
  })

  it('logs skipped-row warnings and keeps the valid rows', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    stubFetch(fakeResponse(csv(VALID_ROW, '2,Broken Row,en')))
    const result = await renderLoaded()
    expect(rowsOf(result.current)).toHaveLength(1)
    expect(result.current.warnings).toEqual([
      expect.objectContaining({ record: 2, reason: 'field-count' }),
    ])
    expect(warn).toHaveBeenCalledOnce()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('skipped record 2'))
  })

  it('exposes refetch that resets error and retries', async () => {
    stubFetch(fakeResponse('', { status: 404 }), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    expect(result.current.status).toBe('error')
    act(() => result.current.refetch())
    expect(result.current.status).toBe('loading')
    await vi.waitFor(() => expect(rowsOf(result.current)).toHaveLength(1))
    expect(result.current.status).toBe('ready')
  })

  it('clears previous data when a refetch fails', async () => {
    stubFetch(fakeResponse(VALID_CSV), fakeResponse('', { status: 404 }))
    const result = await renderLoaded()
    expect(rowsOf(result.current)).toHaveLength(1)
    act(() => result.current.refetch())
    await vi.waitFor(() =>
      expect(errorOf(result.current)).toMatchObject({ kind: 'http', status: 404 })
    )
    expect(result.current.warnings).toEqual([])
  })

  it('classifies a timeout', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    // Never resolves on its own — only rejects when the store's timeout aborts the signal
    stubHangingFetch()
    const { result } = startStore()
    await act(() => vi.advanceTimersByTimeAsync(10_000))
    await vi.waitFor(() => expect(result.current.status).toBe('error'))
    expect(errorOf(result.current)).toMatchObject({ kind: 'timeout' })
  })

  it('ignores a slow response superseded by a refetch', async () => {
    const slow = deferred<FakeResponse>()
    stubFetch(slow.promise, fakeResponse(VALID_CSV))
    const { result } = startStore()
    act(() => result.current.refetch())
    await vi.waitFor(() => expect(rowsOf(result.current)).toHaveLength(1))
    // First request finally answers with 2 rows — must be discarded
    await act(async () => {
      slow.resolve(fakeResponse(csv(VALID_ROW, withId('2'))))
    })
    expect(rowsOf(result.current)).toHaveLength(1)
    expect(result.current.status).toBe('ready')
  })

  it('does not fetch when refetch is called after dispose()', async () => {
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const { result, dispose } = startStore()
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    const { refetch } = result.current
    dispose()
    refetch()
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('start() after dispose() boots nothing', async () => {
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const store = createTvDataStore()
    const before = store.getSnapshot()
    store.dispose()
    store.start()
    await store.whenIdle()
    expect(fetchFn).not.toHaveBeenCalled()
    expect(store.getSnapshot()).toBe(before)
  })
})

describe('refresh (background reload)', () => {
  it('success replaces data + loadedAt without a loading state', async () => {
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(csv(VALID_ROW, withId('2'))))
    const result = await renderLoaded()
    const first = result.current.loadedAt
    expect(first).not.toBeNull()
    let ok: boolean | undefined
    await act(async () => {
      ok = await result.current.refresh()
    })
    expect(ok).toBe(true)
    expect(result.current.status).toBe('ready')
    expect(rowsOf(result.current)).toHaveLength(2)
    expect(result.current.loadedAt!).toBeGreaterThanOrEqual(first!)
    expect(result.current.refreshing).toBe(false)
  })

  it('failure keeps the data and sets no error', async () => {
    stubFetch(fakeResponse(VALID_CSV), fakeResponse('boom', { status: 500 }))
    const result = await renderLoaded()
    let ok: boolean | undefined
    await act(async () => {
      ok = await result.current.refresh()
    })
    expect(ok).toBe(false)
    expect(result.current.status).toBe('ready')
    expect(rowsOf(result.current).map((s) => s.name)).toEqual(['Breaking Bad'])
  })

  it('a second refresh while one runs shares it (one fetch)', async () => {
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    const slow = deferred<FakeResponse>()
    fetchFn.mockReturnValueOnce(slow.promise)
    let a!: Promise<boolean>
    let b!: Promise<boolean>
    act(() => {
      a = result.current.refresh()
      b = result.current.refresh()
    })
    expect(a).toBe(b)
    expect(result.current.refreshing).toBe(true)
    await act(async () => {
      slow.resolve(fakeResponse(VALID_CSV))
      await a
    })
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })

  it('refetch after a refresh still clears data on error', async () => {
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV), fakeResponse('x', { status: 404 }))
    const result = await renderLoaded()
    await act(async () => {
      await result.current.refresh()
    })
    act(() => result.current.refetch())
    await vi.waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current).not.toHaveProperty('data')
  })

  it('refresh after dispose() is a no-op', async () => {
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const hook = startStore()
    await vi.waitFor(() => expect(hook.result.current.status).toBe('ready'))
    const { refresh } = hook.result.current
    hook.dispose()
    expect(await refresh()).toBe(false)
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })
})

describe('refresh with an unchanged CSV', () => {
  it('keeps the same data array (no data-keyed memo reruns) but updates loadedAt', async () => {
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    const before = rowsOf(result.current)
    const firstLoaded = result.current.loadedAt!
    // The refresh happens a second later (only Date is mocked — timers, promises, IndexedDB run as usual)
    vi.setSystemTime(firstLoaded + 1000)
    await act(async () => {
      expect(await result.current.refresh()).toBe(true)
    })
    expect(rowsOf(result.current)).toBe(before)
    expect(result.current.loadedAt).toBe(firstLoaded + 1000)
  })
})

describe('refresh with a broken CSV', () => {
  it('fails every time (never remembered as loaded), keeping the old data and loadedAt', async () => {
    const broken = 'TV ID,Name\n1,"unclosed'
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(broken), fakeResponse(broken))
    const result = await renderLoaded()
    const before = rowsOf(result.current)
    const loaded = result.current.loadedAt
    for (let i = 0; i < 2; i++) {
      await act(async () => {
        expect(await result.current.refresh()).toBe(false)
      })
    }
    expect(rowsOf(result.current)).toBe(before)
    expect(result.current.loadedAt).toBe(loaded)
  })
})

describe('conditional refresh', () => {
  it('sends the validators of the current data and treats 304 as unchanged', async () => {
    const fetchFn = stubFetch(
      fakeResponse(VALID_CSV, {
        headers: { ETag: '"v1"', 'Last-Modified': 'Tue, 01 Dec 2026 10:00:00 GMT' },
      }),
      notModified()
    )
    const result = await renderLoaded()
    const before = rowsOf(result.current)
    const firstLoaded = result.current.loadedAt!
    // The refresh happens a second later (only Date is mocked — timers, promises, IndexedDB run as usual)
    vi.setSystemTime(firstLoaded + 1000)
    await act(async () => {
      expect(await result.current.refresh()).toBe(true)
    })
    expect(requestInit(fetchFn, 1).headers).toEqual({
      'If-None-Match': '"v1"',
      'If-Modified-Since': 'Tue, 01 Dec 2026 10:00:00 GMT',
    })
    expect(rowsOf(result.current)).toBe(before)
    expect(result.current.loadedAt).toBe(firstLoaded + 1000)
  })

  it('sends no conditional headers when the server gave no validators', async () => {
    const fetchFn = stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    await act(async () => {
      await result.current.refresh()
    })
    expect(requestInit(fetchFn, 1).headers).toEqual({})
  })

  it('the full load stays unconditional', async () => {
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    await renderLoaded()
    expect(requestInit(fetchFn, 0).headers).toBeUndefined()
  })

  it('a 304 with no data held is a failure', async () => {
    stubFetch(fakeResponse('', { status: 404 }), notModified())
    const result = await renderLoaded()
    expect(result.current.status).toBe('error')
    await act(async () => {
      expect(await result.current.refresh()).toBe(false)
    })
  })
})

describe('web page instead of the CSV (SPA host fallback)', () => {
  const PAGE =
    '<!doctype html>\n<html><head><title>TV</title></head><body><div id="root"></div></body></html>'

  it('a 200 with index.html is a "not found" http error, marked as a web page', async () => {
    stubFetch(fakeResponse(PAGE))
    const result = await renderLoaded()
    expect(errorOf(result.current)).toEqual({
      kind: 'http',
      status: 404,
      message: 'HTTP 404 Not Found (the server answered with a web page)',
      webPage: true,
    })
  })

  it('also with a BOM, leading whitespace and upper case', async () => {
    stubFetch(fakeResponse('\uFEFF \n<!DOCTYPE HTML><html></html>'))
    const result = await renderLoaded()
    expect(errorOf(result.current)).toMatchObject({ kind: 'http', status: 404, webPage: true })
  })

  it('a real CSV labelled text/html still loads (content decides, not the header)', async () => {
    stubFetch(fakeResponse(VALID_CSV, { headers: { 'Content-Type': 'text/html' } }))
    const result = await renderLoaded()
    expect(result.current.status).toBe('ready')
  })

  it('a background refresh that gets a web page fails and keeps the data', async () => {
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(PAGE))
    const result = await renderLoaded()
    const before = rowsOf(result.current)
    await act(async () => {
      expect(await result.current.refresh()).toBe(false)
    })
    expect(result.current.status).toBe('ready')
    expect(rowsOf(result.current)).toBe(before)
  })

  it('a web page answering the check of the saved copy flags it as possibly out of date', async () => {
    withIdb()
    await writeCachedCsv(CSV_URL, { text: VALID_CSV, savedAt: 1, etag: null, lastModified: null })
    stubFetch(fakeResponse(PAGE))
    const { result } = startStore()
    await vi.waitFor(() => expect(result.current.source).toMatchObject({ phase: 'stale' }))
    expect(result.current.status).toBe('ready')
  })
})

describe('HTTP cache mode', () => {
  it('the full load and Retry revalidate (no-cache); refresh bypasses the cache with its own validators (no-store)', async () => {
    const fetchFn = stubFetch(
      fakeResponse('missing', { status: 404 }),
      fakeResponse(VALID_CSV),
      fakeResponse(VALID_CSV)
    )
    const result = await renderLoaded()
    expect(requestInit(fetchFn, 0).cache).toBe('no-cache')
    act(() => result.current.refetch())
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    expect(requestInit(fetchFn, 1).cache).toBe('no-cache')
    await act(async () => {
      await result.current.refresh()
    })
    expect(requestInit(fetchFn, 2).cache).toBe('no-store')
  })
})

describe('load timing', () => {
  // Every measure recorded, by name → its detail
  function spyMeasures() {
    const spy = vi.spyOn(performance, 'measure')
    const calls = () =>
      spy.mock.calls.map(([name, opts]) => ({
        name,
        detail: (opts as PerformanceMeasureOptions | undefined)?.detail,
      }))
    return { spy, calls, named: (n: string) => calls().filter((c) => c.name === n) }
  }

  it('a network load records a fetch and a parse measure and exposes the durations', async () => {
    const m = spyMeasures()
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    expect(m.named('tvdash:fetch')).toHaveLength(1)
    expect(m.named('tvdash:parse')).toEqual([
      {
        name: 'tvdash:parse',
        detail: { origin: 'network', worker: false, bytes: VALID_CSV.length },
      },
    ])
    expect(result.current.loadTiming).toMatchObject({ origin: 'network', worker: false })
    expect(result.current.loadTiming!.parseMs).not.toBeNull()
  })

  it('a 304 refresh records the request only', async () => {
    stubFetch(fakeResponse(VALID_CSV, { headers: { ETag: '"v1"' } }), notModified())
    const result = await renderLoaded()
    const m = spyMeasures()
    await act(async () => {
      await result.current.refresh()
    })
    // The size of the text it confirmed (nothing was downloaded or parsed)
    expect(m.named('tvdash:fetch')).toEqual([
      {
        name: 'tvdash:fetch',
        detail: { origin: 'network', worker: false, bytes: VALID_CSV.length },
      },
    ])
    expect(m.named('tvdash:parse')).toHaveLength(0)
    expect(result.current.loadTiming).toMatchObject({ origin: 'network', parseMs: null })
  })

  it('a failed or superseded load records nothing', async () => {
    const m = spyMeasures()
    const slow = deferred<FakeResponse>()
    stubFetch(slow.promise, fakeResponse('', { status: 404 }))
    const { result } = startStore()
    act(() => result.current.refetch())
    await vi.waitFor(() => expect(result.current.status).toBe('error'))
    await act(async () => {
      slow.resolve(fakeResponse(VALID_CSV))
    })
    expect(m.named('tvdash:fetch')).toHaveLength(0)
    expect(m.named('tvdash:parse')).toHaveLength(0)
    expect(result.current.loadTiming).toBeNull()
  })

  it('the saved copy and an opened file are labelled by origin', async () => {
    withIdb()
    await writeCachedCsv(CSV_URL, { text: VALID_CSV, savedAt: 1, etag: null, lastModified: null })
    const m = spyMeasures()
    stubFetch(fakeResponse(VALID_CSV))
    const { result } = startStore()
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    expect(m.named('tvdash:fetch')[0]!.detail).toMatchObject({ origin: 'cache' })
    const text = csv(VALID_ROW, withId('2'))
    const file = {
      name: 'mine.csv',
      type: 'text/csv',
      size: text.length,
      text: () => Promise.resolve(text),
    } as unknown as File
    await act(async () => {
      await result.current.openFile(file)
    })
    expect(result.current.loadTiming).toMatchObject({ origin: 'local' })
    expect(m.named('tvdash:parse').slice(-1)[0]!.detail).toMatchObject({
      origin: 'local',
      bytes: text.length,
    })
  })

  it('a browser without performance.measure loads normally', async () => {
    vi.spyOn(performance, 'measure').mockImplementation(() => {
      throw new TypeError('unsupported')
    })
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    expect(result.current.status).toBe('ready')
  })
})

describe('automatic retries of the full load', () => {
  const boom = (status = 503) => fakeResponse('boom', { status })
  // Every status the store went through, in order
  function renderRecording() {
    const statuses: string[] = []
    const store = createTvDataStore()
    started.push(store)
    store.subscribe(() => statuses.push(store.getSnapshot().status))
    statuses.push(store.getSnapshot().status)
    store.start()
    return {
      result: {
        get current(): TvDataState {
          return store.getSnapshot()
        },
      },
      dispose: () => store.dispose(),
      statuses,
    }
  }

  it('a network error then a success: the data appears and no error was ever shown', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const fetchFn = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(fakeResponse(VALID_CSV))
    vi.stubGlobal('fetch', fetchFn)
    const { result, statuses } = renderRecording()
    await act(() => vi.advanceTimersByTimeAsync(1_000))
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    expect(fetchFn).toHaveBeenCalledTimes(2)
    expect(statuses).not.toContain('error')
  })

  it('503 every time: three requests (now, ~1s, ~4s), then the server error', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const fetchFn = stubFetch(boom(), boom(), boom())
    const { result } = renderRecording()
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(fetchFn).toHaveBeenCalledTimes(1)
    await act(() => vi.advanceTimersByTimeAsync(999))
    expect(fetchFn).toHaveBeenCalledTimes(1)
    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(fetchFn).toHaveBeenCalledTimes(2)
    expect(result.current.status).toBe('loading')
    await act(() => vi.advanceTimersByTimeAsync(3_000))
    await vi.waitFor(() => expect(result.current.status).toBe('error'))
    expect(fetchFn).toHaveBeenCalledTimes(3)
    expect(errorOf(result.current)).toMatchObject({ kind: 'http', status: 503 })
  })

  it.each([
    ['not found', () => fakeResponse('', { status: 404 })],
    ['another 4xx', () => fakeResponse('', { status: 403 })],
    ['a web page', () => fakeResponse('<!doctype html><html></html>')],
    ['a file that cannot be read', () => fakeResponse('ID,Title\n1,A')],
  ])('%s fails after a single request', async (_label, response) => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const fetchFn = stubFetch(response(), fakeResponse(VALID_CSV))
    const { result } = renderRecording()
    await vi.waitFor(() => expect(result.current.status).toBe('error'))
    await act(() => vi.advanceTimersByTimeAsync(5_000))
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('a timeout is not retried', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const fetchFn = stubHangingFetch()
    const { result } = renderRecording()
    await act(() => vi.advanceTimersByTimeAsync(10_000))
    await vi.waitFor(() => expect(result.current.status).toBe('error'))
    await act(() => vi.advanceTimersByTimeAsync(5_000))
    expect(errorOf(result.current)).toMatchObject({ kind: 'timeout' })
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('nothing is retried while the browser is offline', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    const fetchFn = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    vi.stubGlobal('fetch', fetchFn)
    const { result } = renderRecording()
    await vi.waitFor(() => expect(result.current.status).toBe('error'))
    await act(() => vi.advanceTimersByTimeAsync(5_000))
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('Retry during the wait replaces the pending retry (no extra request from the old load)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const fetchFn = stubFetch(boom(), fakeResponse(VALID_CSV))
    const { result } = renderRecording()
    await act(() => vi.advanceTimersByTimeAsync(0))
    act(() => result.current.refetch())
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    await act(() => vi.advanceTimersByTimeAsync(5_000))
    expect(fetchFn).toHaveBeenCalledTimes(2)
    expect(result.current.status).toBe('ready')
  })

  it('dispose() during the wait cancels the retry', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const fetchFn = stubFetch(boom(), fakeResponse(VALID_CSV))
    const { dispose } = renderRecording()
    await act(() => vi.advanceTimersByTimeAsync(0))
    dispose()
    await act(() => vi.advanceTimersByTimeAsync(5_000))
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('opening a local file during the wait cancels the retry', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const fetchFn = stubFetch(boom(), fakeResponse(VALID_CSV))
    const { result } = renderRecording()
    await act(() => vi.advanceTimersByTimeAsync(0))
    const text = csv(VALID_ROW, withId('2'))
    const local = {
      name: 'mine.csv',
      type: 'text/csv',
      size: text.length,
      text: () => Promise.resolve(text),
    } as unknown as File
    await act(async () => {
      await result.current.openFile(local)
    })
    await act(() => vi.advanceTimersByTimeAsync(5_000))
    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(result.current.source).toMatchObject({ kind: 'local' })
    expect(rowsOf(result.current)).toHaveLength(2)
  })
})

describe('instant start from the saved copy', () => {
  const SAVED_AT = 1_700_000_000_000
  const save = (text: string, etag: string | null = null) =>
    writeCachedCsv(CSV_URL, { text, savedAt: SAVED_AT, etag, lastModified: null })

  it('shows the saved data at once, then replaces it with the network copy', async () => {
    withIdb()
    await save(VALID_CSV)
    const slow = deferred<FakeResponse>()
    stubFetch(slow.promise)
    const { result } = startStore()
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    expect(rowsOf(result.current)).toHaveLength(1)
    expect(result.current).toMatchObject({
      loadedAt: SAVED_AT,
      source: { kind: 'site', phase: 'cached-checking' },
    })
    await act(async () => {
      slow.resolve(fakeResponse(csv(VALID_ROW, withId('2'))))
    })
    await vi.waitFor(() => expect(rowsOf(result.current)).toHaveLength(2))
    expect(result.current.loadedAt!).toBeGreaterThan(SAVED_AT)
    await vi.waitFor(async () =>
      expect((await readCachedCsv(CSV_URL))?.text).toBe(csv(VALID_ROW, withId('2')))
    )
  })

  it('revalidates with the saved validators; 304 confirms the same rows', async () => {
    withIdb()
    await save(VALID_CSV, '"v1"')
    const fetchFn = stubFetch(notModified())
    const { result } = startStore()
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    const rows = rowsOf(result.current)
    await vi.waitFor(() => expect(result.current.loadedAt!).toBeGreaterThan(SAVED_AT))
    expect(requestInit(fetchFn, 0).headers).toEqual({ 'If-None-Match': '"v1"' })
    expect(rowsOf(result.current)).toBe(rows)
  })

  it('a failed check keeps the saved data and flags it; a later success clears the flag', async () => {
    withIdb()
    await save(VALID_CSV)
    stubFetch(fakeResponse('boom', { status: 500 }), fakeResponse(VALID_CSV))
    const { result } = startStore()
    await vi.waitFor(() => expect(result.current.source).toMatchObject({ phase: 'stale' }))
    expect(result.current.status).toBe('ready')
    expect(rowsOf(result.current)).toHaveLength(1)
    await act(async () => {
      expect(await result.current.refresh()).toBe(true)
    })
    expect(result.current.source).not.toMatchObject({ phase: 'stale' })
  })

  it('a saved copy that no longer parses is ignored: the normal load runs', async () => {
    withIdb()
    await save('TV ID,Name\n1,"unclosed')
    stubFetch(fakeResponse(VALID_CSV))
    const { result } = startStore()
    expect(result.current.status).toBe('loading')
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.loadedAt).not.toBe(SAVED_AT)
    await vi.waitFor(async () => expect((await readCachedCsv(CSV_URL))?.text).toBe(VALID_CSV))
  })

  it('a 304 only writes a confirmation: the saved text keeps its own time', async () => {
    withIdb()
    await save(VALID_CSV, '"v1"')
    stubFetch(notModified())
    const { result } = startStore()
    await vi.waitFor(() => expect(result.current.loadedAt!).toBeGreaterThan(SAVED_AT))
    await vi.waitFor(async () =>
      expect((await readCachedCsv(CSV_URL))?.savedAt).toBe(result.current.loadedAt)
    )
    expect(await readCachedCsv(CSV_URL)).toMatchObject({
      text: VALID_CSV,
      textSavedAt: SAVED_AT,
      etag: '"v1"',
    })
  })

  it('the same text in a 200 only writes a confirmation too', async () => {
    withIdb()
    await save(VALID_CSV)
    stubFetch(fakeResponse(VALID_CSV, { headers: { ETag: '"v2"' } }))
    const { result } = startStore()
    await vi.waitFor(() => expect(result.current.loadedAt!).toBeGreaterThan(SAVED_AT))
    await vi.waitFor(async () => expect((await readCachedCsv(CSV_URL))?.etag).toBe('"v2"'))
    expect(await readCachedCsv(CSV_URL)).toMatchObject({
      textSavedAt: SAVED_AT,
      savedAt: result.current.loadedAt,
    })
  })

  it('a changed text is written whole', async () => {
    withIdb()
    await save(VALID_CSV)
    const two = csv(VALID_ROW, withId('2'))
    stubFetch(fakeResponse(two))
    const { result } = startStore()
    await vi.waitFor(() => expect(rowsOf(result.current)).toHaveLength(2))
    await vi.waitFor(async () => expect((await readCachedCsv(CSV_URL))?.text).toBe(two))
    const saved = await readCachedCsv(CSV_URL)
    expect(saved!.textSavedAt).toBe(saved!.savedAt)
    expect(saved!.textSavedAt).toBeGreaterThan(SAVED_AT)
  })

  it('a text write that failed is redone by the next confirmation (not confirmed as stored)', async () => {
    withIdb()
    await save(VALID_CSV)
    const two = csv(VALID_ROW, withId('2'))
    stubFetch(fakeResponse(two), notModified())
    // The new text's write fails (quota / a reset in another tab…)
    const put = vi.spyOn(FakeObjectStore.prototype, 'put').mockImplementationOnce(() => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError')
    })
    const { result } = startStore()
    await vi.waitFor(() => expect(rowsOf(result.current)).toHaveLength(2))
    await vi.waitFor(() => expect(put).toHaveBeenCalled())
    expect((await readCachedCsv(CSV_URL))?.text).toBe(VALID_CSV)
    // A 304: the text it confirms isn't stored — so it's written whole now
    await act(async () => {
      await result.current.refresh()
    })
    await vi.waitFor(async () => expect((await readCachedCsv(CSV_URL))?.text).toBe(two))
  })

  it('the instant start shows the time of the newest confirmation', async () => {
    withIdb()
    await save(VALID_CSV)
    await confirmCachedCsv(CSV_URL, {
      textSavedAt: SAVED_AT,
      savedAt: SAVED_AT + 60_000,
      etag: '"v9"',
      lastModified: null,
    })
    const slow = deferred<FakeResponse>()
    const fetchFn = stubFetch(slow.promise)
    const { result } = startStore()
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.loadedAt).toBe(SAVED_AT + 60_000)
    // …and revalidates with the confirmation's validators
    await vi.waitFor(() => expect(fetchFn).toHaveBeenCalled())
    expect(requestInit(fetchFn, 0).headers).toEqual({ 'If-None-Match': '"v9"' })
  })

  it('a successful full load saves the copy', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    await renderLoaded()
    await vi.waitFor(async () => expect((await readCachedCsv(CSV_URL))?.text).toBe(VALID_CSV))
  })
})

describe('local CSV source', () => {
  const file = (text: string, name = 'mine.csv', type = 'text/csv') =>
    ({ name, type, size: text.length, text: () => Promise.resolve(text) }) as unknown as File
  const TWO = csv(VALID_ROW, withId('2'))

  it('opening a file replaces the data in place, remembers it, and turns refresh off', async () => {
    withIdb()
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    let res: Awaited<ReturnType<typeof result.current.openFile>> | undefined
    await act(async () => {
      res = await result.current.openFile(file(TWO))
    })
    expect(res).toEqual({ status: 'opened', name: 'mine.csv', shows: 2, remembered: true })
    expect(result.current.status).toBe('ready')
    expect(rowsOf(result.current)).toHaveLength(2)
    expect(result.current.source).toMatchObject({
      kind: 'local',
      name: 'mine.csv',
      size: TWO.length,
    })
    expect((await readLocalSource())?.content).toBe(TWO)
    await act(async () => {
      expect(await result.current.refresh()).toBe(false)
    })
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('a real File is remembered as its Blob, and boot parses it from there', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    const first = await renderLoaded()
    // Node's File: jsdom's File / Blob can't be structured-cloned into fake-indexeddb
    const real = new NodeFile([TWO], 'mine.csv', { type: 'text/csv' }) as unknown as File
    await act(async () => {
      await first.current.openFile(real)
    })
    const saved = await readLocalSource()
    expect(typeof saved?.content).not.toBe('string')
    expect(await (saved?.content as Blob).text()).toBe(TWO)
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const second = await renderLoaded()
    expect(rowsOf(second.current)).toHaveLength(2)
    expect(second.current.source).toMatchObject({ kind: 'local', name: 'mine.csv' })
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it("a remembered file that can't be read back is forgotten; the saved site copy still starts at once", async () => {
    withIdb()
    await writeCachedCsv(CSV_URL, { text: VALID_CSV, savedAt: 1, etag: null, lastModified: null })
    await writeLocalSource({ name: 'big.csv', size: 3, openedAt: 1, text: 'abc' })
    // Boot's first get of the remembered file fails — as Chrome fails a value too large to read
    // back (the Recent list's read at start, another store, is left alone)
    const realGet = FakeObjectStore.prototype.get
    let thrown = false
    vi.spyOn(FakeObjectStore.prototype, 'get').mockImplementation(function (
      this: InstanceType<typeof FakeObjectStore>,
      key: IDBValidKey | IDBKeyRange
    ) {
      if (!thrown && this.name === 'source') {
        thrown = true
        throw new DOMException('Failed to read large IndexedDB value', 'UnknownError')
      }
      return realGet.call(this, key)
    })
    const slow = deferred<FakeResponse>()
    stubFetch(slow.promise)
    const { result } = startStore()
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.loadedAt).toBe(1)
    expect(result.current.source).toMatchObject({ kind: 'site' })
    await vi.waitFor(async () => expect(await readLocalSource()).toBeNull())
  })

  it('a remembered file is used at boot without requesting the site CSV', async () => {
    withIdb()
    await writeLocalSource({ name: 'mine.csv', size: TWO.length, openedAt: 42, text: TWO })
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    expect(rowsOf(result.current)).toHaveLength(2)
    expect(result.current.source).toEqual({
      kind: 'local',
      name: 'mine.csv',
      size: TWO.length,
      openedAt: 42,
      phase: 'ready',
    })
    expect(result.current.loadedAt).toBe(42)
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('a remembered file that no longer parses is forgotten: the site CSV loads', async () => {
    withIdb()
    await writeLocalSource({ name: 'bad.csv', size: 5, openedAt: 1, text: 'ID,Title\n1,A' })
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    expect(result.current.source).toMatchObject({ kind: 'site' })
    expect(rowsOf(result.current)).toHaveLength(1)
    await vi.waitFor(async () => expect(await readLocalSource()).toBeNull())
  })

  it('an unusable file keeps the data and the source', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    const before = rowsOf(result.current)
    const tryOpen = async (f: File) => {
      let r: Awaited<ReturnType<typeof result.current.openFile>> | undefined
      await act(async () => {
        r = await result.current.openFile(f)
      })
      return r!
    }
    expect(await tryOpen(file('ID,Title\n1,A'))).toMatchObject({
      status: 'failed',
      reason: expect.stringContaining('missing required columns'),
    })
    expect(await tryOpen(file(VALID_CSV, 'notes.txt', 'text/plain'))).toMatchObject({
      status: 'failed',
      reason: 'it is not a CSV file',
    })
    const huge = { ...file(VALID_CSV), size: 21 * 1024 * 1024 } as File
    expect(await tryOpen(huge)).toMatchObject({
      status: 'failed',
      reason: 'it is larger than 20 MB',
    })
    expect(rowsOf(result.current)).toBe(before)
    expect(result.current.source).toMatchObject({ kind: 'site' })
  })

  it('a file opened from the error screen shows its data', async () => {
    withIdb()
    stubFetch(fakeResponse('', { status: 404, statusText: '' }))
    const result = await renderLoaded()
    expect(result.current.status).toBe('error')
    await act(async () => {
      await result.current.openFile(file(VALID_CSV))
    })
    expect(result.current.status).toBe('ready')
  })

  it('switching back to the site forgets the file and loads the site CSV', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    await act(async () => {
      await result.current.openFile(file(TWO))
    })
    act(() => result.current.switchToSiteData())
    await vi.waitFor(() => expect(result.current.source).toMatchObject({ kind: 'site' }))
    await vi.waitFor(() => expect(rowsOf(result.current)).toHaveLength(1))
    // Forgotten once the Undo offer closes
    act(() => result.current.confirmForget())
    await idle()
    expect(await readLocalSource()).toBeNull()
  })

  it("switching back clears the file's skipped-row warnings while the site CSV loads", async () => {
    withIdb()
    const slow = deferred<FakeResponse>()
    stubFetch(fakeResponse(VALID_CSV), slow.promise)
    const result = await renderLoaded()
    // A duplicate TV ID → one skipped-row warning
    await act(async () => {
      await result.current.openFile(file(csv(VALID_ROW, VALID_ROW)))
    })
    expect(result.current.warnings).toHaveLength(1)
    act(() => result.current.switchToSiteData())
    await vi.waitFor(() => expect(result.current.status).toBe('loading'))
    expect(result.current.warnings).toEqual([])
    await act(async () => {
      slow.resolve(fakeResponse(VALID_CSV))
    })
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
  })

  it('a file still being read when the user switches back to the site is not used', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    await act(async () => {
      await result.current.openFile(file(TWO))
    })
    let release!: (text: string) => void
    const slow = {
      ...file(TWO),
      name: 'slow.csv',
      text: () =>
        new Promise<string>((r) => {
          release = r
        }),
    } as File
    let pending!: ReturnType<typeof result.current.openFile>
    act(() => {
      pending = result.current.openFile(slow)
    })
    // The file is read inside the parse (v0.4.94): wait until that read is under way
    await vi.waitFor(() => expect(release).toBeTypeOf('function'))
    act(() => result.current.switchToSiteData())
    let res: Awaited<typeof pending> | undefined
    await act(async () => {
      release(TWO)
      res = await pending
    })
    expect(res).toMatchObject({ status: 'superseded', name: 'slow.csv' })
    await vi.waitFor(() => expect(rowsOf(result.current)).toHaveLength(1))
    expect(result.current.source).toMatchObject({ kind: 'site' })
    act(() => result.current.confirmForget())
    await idle()
    expect(await readLocalSource()).toBeNull()
  })

  it('a slower, older open does not replace a newer one', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    let release!: (text: string) => void
    const slow = {
      ...file(VALID_CSV),
      name: 'old.csv',
      text: () =>
        new Promise<string>((r) => {
          release = r
        }),
    } as File
    let pending!: ReturnType<typeof result.current.openFile>
    act(() => {
      pending = result.current.openFile(slow)
    })
    await act(async () => {
      await result.current.openFile(file(TWO, 'new.csv'))
    })
    let res: Awaited<typeof pending> | undefined
    await act(async () => {
      release(VALID_CSV)
      res = await pending
    })
    expect(res).toMatchObject({ status: 'superseded', name: 'old.csv' })
    expect(result.current.source).toMatchObject({ kind: 'local', name: 'new.csv' })
    expect(rowsOf(result.current)).toHaveLength(2)
    expect((await readLocalSource())?.name).toBe('new.csv')
  })

  it("switching back right after opening (before the file is saved) isn't undone on the next visit", async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    let pending!: ReturnType<typeof result.current.openFile>
    act(() => {
      pending = result.current.openFile(file(TWO))
    })
    await vi.waitFor(() => expect(result.current.source).toMatchObject({ kind: 'local' }), {
      interval: 1,
    })
    act(() => {
      result.current.switchToSiteData()
      result.current.confirmForget()
    })
    await act(async () => {
      await pending
    })
    await act(idle)
    expect(await readLocalSource()).toBeNull()
  })

  it('a file opened while boot is still reading the saved copy is not replaced by it', async () => {
    withIdb()
    await writeCachedCsv(CSV_URL, { text: VALID_CSV, savedAt: 1, etag: null, lastModified: null })
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const { result } = startStore()
    // Before the IndexedDB reads resolve
    await act(async () => {
      await result.current.openFile(file(TWO))
    })
    // Let the boot's reads finish (they're superseded and must not publish)
    await act(idle)
    expect(result.current.source).toMatchObject({ kind: 'local' })
    expect(rowsOf(result.current)).toHaveLength(2)
    expect(result.current.source).not.toMatchObject({ phase: 'stale' })
    expect(fetchFn).not.toHaveBeenCalled()
  })
})

describe('boot overtaken by a file open', () => {
  it('a file opened while the saved copy is still parsing wins over the boot', async () => {
    withIdb()
    // A big saved copy: parsed by the held (fake) worker, so the boot waits on it
    await writeCachedCsv(CSV_URL, { text: bigCsv(), savedAt: 1, etag: null, lastModified: null })
    const w = fakeParseWorker({ progress: [], hold: true })
    vi.stubGlobal('Worker', w.Worker)
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const { result } = startStore()
    await vi.waitFor(() => expect(w.created).toHaveLength(1))
    const two = csv(VALID_ROW, withId('2'))
    const res = await result.current.openFile({
      name: 'mine.csv',
      type: 'text/csv',
      size: two.length,
      text: () => Promise.resolve(two),
    } as unknown as File)
    expect(res).toMatchObject({ status: 'opened', shows: 2 })
    // The boot's parse finishes now: superseded, it must not publish
    w.release()
    await idle()
    expect(result.current.source).toMatchObject({ kind: 'local', name: 'mine.csv' })
    expect(rowsOf(result.current)).toHaveLength(2)
    expect(fetchFn).not.toHaveBeenCalled()
  })
})

describe('followed local file (File System Access handle)', () => {
  const TWO = csv(VALID_ROW, withId('2'))
  const THREE = csv(VALID_ROW, withId('2'), withId('3'))
  // A handle whose file / permission the test controls
  function fakeHandle(text: string, lastModified = 1) {
    const state = {
      text,
      lastModified,
      permission: 'granted' as PermissionState,
      request: 'granted' as PermissionState,
      missing: false,
    }
    const handle = {
      kind: 'file',
      name: 'mine.csv',
      getFile: async () => {
        if (state.missing) throw new DOMException('gone', 'NotFoundError')
        const text = state.text
        return {
          name: 'mine.csv',
          type: 'text/csv',
          size: text.length,
          lastModified: state.lastModified,
          text: () => Promise.resolve(text),
        } as unknown as File
      },
      queryPermission: async () => state.permission,
      requestPermission: async () => state.request,
    }
    return { handle: handle as unknown as FileSystemFileHandle, state }
  }

  async function openFollowed(text = TWO) {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    const h = fakeHandle(text)
    await act(async () => {
      await result.current.openFile(await h.handle.getFile(), h.handle)
    })
    return { result, h }
  }

  it('opening with a handle follows the file', async () => {
    const { result } = await openFollowed()
    expect(result.current.source).toMatchObject({ kind: 'local', phase: 'following' })
  })

  it('unchanged modification time → nothing re-read; changed → new data', async () => {
    const { result, h } = await openFollowed()
    let r: Awaited<ReturnType<typeof result.current.refreshLocal>> | undefined
    await act(async () => {
      r = await result.current.refreshLocal()
    })
    expect(r).toEqual({ kind: 'unchanged' })
    h.state.text = THREE
    h.state.lastModified = 2
    await act(async () => {
      r = await result.current.refreshLocal()
    })
    expect(r).toMatchObject({ kind: 'opened', result: { status: 'opened', shows: 3 } })
    expect(rowsOf(result.current)).toHaveLength(3)
  })

  it('no permission → needs-permission; reconnect granted → re-read; denied → unchanged', async () => {
    const { result, h } = await openFollowed()
    h.state.permission = 'prompt'
    await act(async () => {
      await result.current.refreshLocal()
    })
    expect(result.current.source).toMatchObject({ phase: 'needs-permission' })
    h.state.request = 'denied'
    let r: Awaited<ReturnType<typeof result.current.reconnect>> | undefined
    await act(async () => {
      r = await result.current.reconnect()
    })
    expect(r).toMatchObject({ kind: 'unavailable' })
    h.state.request = 'granted'
    h.state.permission = 'granted'
    h.state.text = THREE
    h.state.lastModified = 3
    await act(async () => {
      r = await result.current.reconnect()
    })
    expect(result.current.source).toMatchObject({ phase: 'following' })
    expect(rowsOf(result.current)).toHaveLength(3)
  })

  it('a moved / deleted file keeps the copy and stops following', async () => {
    const { result, h } = await openFollowed()
    h.state.missing = true
    let r: Awaited<ReturnType<typeof result.current.refreshLocal>> | undefined
    await act(async () => {
      r = await result.current.refreshLocal()
    })
    expect(r).toEqual({ kind: 'unavailable', reason: 'it was moved or deleted' })
    expect(result.current.source).toMatchObject({ phase: 'ready' })
    expect(rowsOf(result.current)).toHaveLength(2)
  })

  it('a re-check that finishes after the user switched back to the site leaves the site source alone', async () => {
    const { result, h } = await openFollowed()
    let grant!: (s: PermissionState) => void
    const gate = new Promise<PermissionState>((r) => {
      grant = r
    })
    ;(h.handle as unknown as { queryPermission: () => Promise<PermissionState> }).queryPermission =
      () => gate
    let pending: Promise<unknown> | undefined
    act(() => {
      pending = result.current.refreshLocal()
    })
    act(() => result.current.switchToSiteData())
    let r: unknown
    await act(async () => {
      grant('prompt')
      r = await pending
    })
    expect(r).toEqual({ kind: 'skipped' })
    expect(result.current.source).toMatchObject({ kind: 'site' })
  })

  it('a changed file still being read when the user switches back is skipped, not reported as a failure', async () => {
    const { result, h } = await openFollowed()
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    let release!: () => void
    const gate = new Promise<void>((r) => {
      release = r
    })
    h.handle.getFile = async () =>
      ({
        name: 'mine.csv',
        type: 'text/csv',
        size: THREE.length,
        lastModified: 2,
        text: async () => {
          await gate
          return THREE
        },
      }) as unknown as File
    let pending: Promise<unknown> | undefined
    act(() => {
      pending = result.current.refreshLocal()
    })
    // Let refreshLocal reach the file read (a macrotask: its permission check + getFile resolve first)
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0))
    })
    act(() => result.current.switchToSiteData())
    let r: unknown
    await act(async () => {
      release()
      r = await pending
    })
    expect(r).toEqual({ kind: 'skipped' })
    expect(result.current.source).toMatchObject({ kind: 'site' })
  })

  it('a re-read waiting on permission is not skipped when reconnect() only changes `follow`', async () => {
    const { result, h } = await openFollowed()
    let grant!: (s: PermissionState) => void
    const gate = new Promise<PermissionState>((r) => {
      grant = r
    })
    const query = h.handle.queryPermission!.bind(h.handle)
    ;(h.handle as unknown as { queryPermission: () => Promise<PermissionState> }).queryPermission =
      () => gate
    // A tab-return re-read, held on the permission check
    const pending = result.current.refreshLocal()
    // Meanwhile the user clicks Reconnect: same file, `follow` rewritten — not a source choice
    ;(h.handle as unknown as { queryPermission: typeof query }).queryPermission = query
    expect(await result.current.reconnect()).toEqual({ kind: 'unchanged' })
    grant('granted')
    expect(await pending).toEqual({ kind: 'unchanged' })
    expect(result.current.source).toMatchObject({ kind: 'local', phase: 'following' })
  })

  // Found by the model test's analysis (0.4.196): the re-read's open used to abort the user's
  // newer open in flight, which then resolved as overtaken while the old file was re-published
  it("a re-read never overtakes the user's open in flight", async () => {
    const { result, h } = await openFollowed()
    h.state.text = THREE
    h.state.lastModified = 2
    let release!: () => void
    const gate = new Promise<void>((r) => {
      release = r
    })
    const other = {
      name: 'other.csv',
      type: 'text/csv',
      size: VALID_CSV.length,
      lastModified: 1,
      text: async () => {
        await gate
        return VALID_CSV
      },
    } as unknown as File
    let opening: Promise<unknown> | undefined
    act(() => {
      opening = result.current.openFile(other)
    })
    let r: unknown
    await act(async () => {
      r = await result.current.refreshLocal()
    })
    expect(r).toEqual({ kind: 'skipped' })
    await act(async () => {
      release()
      await opening
    })
    expect(await opening).toMatchObject({ status: 'opened', name: 'other.csv' })
    expect(result.current.source).toMatchObject({ kind: 'local', name: 'other.csv' })
    expect(rowsOf(result.current)).toHaveLength(1)
  })

  it('a file opened without a handle is a copy (nothing to re-read)', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    await act(async () => {
      await result.current.openFile({
        name: 'mine.csv',
        type: 'text/csv',
        size: TWO.length,
        lastModified: 1,
        text: () => Promise.resolve(TWO),
      } as unknown as File)
    })
    expect(result.current.source).toMatchObject({ phase: 'ready' })
    let r: Awaited<ReturnType<typeof result.current.refreshLocal>> | undefined
    await act(async () => {
      r = await result.current.refreshLocal()
    })
    expect(r).toEqual({ kind: 'skipped' })
  })
})

describe('progress while a big local file is parsed', () => {
  // A worker whose result is held until the test releases it (one per worker, in creation order);
  // progress 0 / 30 / 70 arrives first
  let worker = fakeParseWorker({ progress: [0, 30, 70], hold: true })
  const useHeldWorker = () => {
    worker = fakeParseWorker({ progress: [0, 30, 70], hold: true })
    vi.stubGlobal('Worker', worker.Worker)
  }
  const releaseResult = () => worker.release()

  it('openProgress names the file and the percent while parsing, then clears when the data is in', async () => {
    useHeldWorker()
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    const text = bigCsv()
    const file = {
      name: 'export.csv',
      type: 'text/csv',
      size: text.length,
      text: () => Promise.resolve(text),
    } as unknown as File
    let pending!: ReturnType<typeof result.current.openFile>
    act(() => {
      pending = result.current.openFile(file)
    })
    await vi.waitFor(() =>
      expect(result.current.openProgress).toEqual({ name: 'export.csv', percent: 70 })
    )
    await act(async () => {
      releaseResult()
      await pending
    })
    expect(result.current.openProgress).toBeNull()
    expect(result.current.source).toMatchObject({ kind: 'local', name: 'export.csv' })
  })

  it('a second big open owns the progress: the older one never overwrites or clears it', async () => {
    useHeldWorker()
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    const text = bigCsv()
    const big = (name: string) =>
      ({
        name,
        type: 'text/csv',
        size: text.length,
        text: () => Promise.resolve(text),
      }) as unknown as File
    let first!: ReturnType<typeof result.current.openFile>
    let second!: ReturnType<typeof result.current.openFile>
    act(() => {
      first = result.current.openFile(big('a.csv'))
    })
    await vi.waitFor(() => expect(result.current.openProgress?.name).toBe('a.csv'))
    act(() => {
      second = result.current.openFile(big('b.csv'))
    })
    await vi.waitFor(() =>
      expect(result.current.openProgress).toEqual({ name: 'b.csv', percent: 70 })
    )
    // The overtaken first open finishes: progress and "opening" stay with b.csv
    await act(async () => {
      releaseResult()
      await first
    })
    expect(await first).toMatchObject({ status: 'superseded' })
    expect(result.current.opening).toBe(true)
    expect(result.current.openProgress?.name).toBe('b.csv')
    await act(async () => {
      releaseResult()
      await second
    })
    expect(result.current.opening).toBe(false)
    expect(result.current.openProgress).toBeNull()
    expect(result.current.source).toMatchObject({ kind: 'local', name: 'b.csv' })
  })

  it('stopping the store mid-open clears "opening" and the progress', async () => {
    useHeldWorker()
    stubFetch(fakeResponse(VALID_CSV))
    const store = createTvDataStore()
    store.start()
    await vi.waitFor(() => expect(store.getSnapshot().status).toBe('ready'))
    const text = bigCsv()
    const pending = store.getSnapshot().openFile({
      name: 'x.csv',
      type: 'text/csv',
      size: text.length,
      text: () => Promise.resolve(text),
    } as unknown as File)
    await vi.waitFor(() => expect(store.getSnapshot().openProgress).not.toBeNull())
    store.dispose()
    expect(store.getSnapshot()).toMatchObject({ opening: false, openProgress: null })
    releaseResult()
    expect(await pending).toMatchObject({ status: 'superseded' })
  })

  it('a small file reports no progress', async () => {
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    const seen: unknown[] = []
    const text = csv(VALID_ROW, withId('2'))
    const file = {
      name: 'small.csv',
      type: 'text/csv',
      size: text.length,
      text: () => Promise.resolve(text),
    } as unknown as File
    await act(async () => {
      await result.current.openFile(file)
    })
    seen.push(result.current.openProgress)
    expect(seen).toEqual([null])
  })
})

describe('whenIdle (tests)', () => {
  it('resolves at once for a store with nothing running', async () => {
    const store = createTvDataStore()
    await store.whenIdle()
    store.dispose()
  })

  it('resolves once the remembered-file write has landed', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    const { store, result } = startStore()
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    const two = csv(VALID_ROW, withId('2'))
    void result.current.openFile({
      name: 'mine.csv',
      type: 'text/csv',
      size: two.length,
      text: () => Promise.resolve(two),
    } as unknown as File)
    // The open itself isn't tracked until it queues its write — wait for the source to switch
    await vi.waitFor(() => expect(result.current.source).toMatchObject({ kind: 'local' }), {
      interval: 1,
    })
    await store.whenIdle()
    expect((await readLocalSource())?.name).toBe('mine.csv')
  })
})

describe('meta as one object', () => {
  it('a progress tick keeps the same meta; a meta field change replaces it', async () => {
    // A worker that reports progress and holds its result
    vi.stubGlobal('Worker', fakeParseWorker({ progress: [0, 30, 70], hold: true }).Worker)
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(csv(VALID_ROW, withId('2'))))
    const { result } = startStore()
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    const meta = result.current.meta
    expect(meta).toMatchObject({
      source: { kind: 'site' },
      opening: false,
      refresh: result.current.refresh,
    })
    expect(meta).not.toHaveProperty('openProgress')
    expect(meta).not.toHaveProperty('refetch')
    // A big file's parse: `opening` replaces meta once, progress ticks don't
    const text = bigCsv()
    void result.current.openFile({
      name: 'x.csv',
      type: 'text/csv',
      size: text.length,
      text: () => Promise.resolve(text),
    } as unknown as File)
    expect(result.current.meta).not.toBe(meta)
    expect(result.current.meta.opening).toBe(true)
    const opening = result.current.meta
    await vi.waitFor(() => expect(result.current.openProgress).not.toBeNull())
    expect(result.current.meta).toBe(opening)
  })

  it('a refresh with new rows replaces meta once (loadedAt), not for the rows alone', async () => {
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(csv(VALID_ROW, withId('2'))))
    const result = await renderLoaded()
    const before = result.current.meta
    await act(async () => {
      await result.current.refresh()
    })
    expect(result.current.meta).not.toBe(before)
    expect(result.current.meta.loadedAt).toBe(result.current.loadedAt)
  })
})

describe('one change per source choice', () => {
  // Found by the model test's analysis (0.4.196): opening a file published its rows before the
  // source said 'local', and "Use the site's data" switched the source before dropping the file's
  // rows — a listener could see one without the other
  it('no listener sees the new data with the old source, or the reverse', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const { store, result } = startStore()
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    await idle()
    const seen: string[] = []
    store.subscribe(() => {
      const s = store.getSnapshot()
      if (s.status === 'ready') seen.push(`${s.source.kind}:${s.data.length}`)
    })
    const two = csv(VALID_ROW, withId('2'))
    await act(() =>
      result.current.openFile({
        name: 'mine.csv',
        type: 'text/csv',
        size: two.length,
        text: () => Promise.resolve(two),
      } as unknown as File)
    )
    act(() => result.current.switchToSiteData())
    await vi.waitFor(() =>
      expect(result.current.status === 'ready' && result.current.source.kind).toBe('site')
    )
    await idle()
    expect(seen).toContain('local:2')
    expect(seen.filter((x) => x !== 'site:1' && x !== 'local:2')).toEqual([])
  })
})

describe('a site load that finishes under another source', () => {
  // Found by the model test (0.4.200 test run): until boot publishes the remembered file the source
  // reads 'site', so refresh() starts a site load; landing after boot's publish, it showed the site's
  // rows under the remembered file's name
  it("a refresh started during boot doesn't replace the remembered file", async () => {
    withIdb()
    const big = bigCsv()
    await writeLocalSource({ name: 'mine.csv', size: big.length, openedAt: 1, text: big })
    // The remembered file goes to the held (fake) worker, so boot waits on it
    const w = fakeParseWorker({ progress: [], hold: true })
    vi.stubGlobal('Worker', w.Worker)
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const { result } = startStore()
    await vi.waitFor(() => expect(w.created).toHaveLength(1))
    expect(result.current.source).toMatchObject({ kind: 'site' })
    // Nothing loaded yet: no refresh (a site text published now would be "fresh" while loading,
    // and could replace the file — the model test's counterexample)
    expect(await result.current.refresh()).toBe(false)
    expect(fetchFn).not.toHaveBeenCalled()
    w.release()
    await vi.waitFor(() => expect(result.current.source).toMatchObject({ kind: 'local' }))
    await idle()
    expect(result.current.source).toMatchObject({ kind: 'local', name: 'mine.csv' })
    expect(fetchFn).not.toHaveBeenCalled()
    expect(result.current.pendingReplace).toBeNull()
  })
})

describe('what changed, per load (lastChange / sinceVisit)', () => {
  const SAVED_AT = 1_700_000_000_000
  const TWO = csv(VALID_ROW, withId('2'))
  const twoRenamed = csv(VALID_ROW.replace('Breaking Bad', 'Breaking Bad 2'), withId('3'))

  it('a first load is no change', async () => {
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    expect(result.current.lastChange).toBeNull()
    expect(result.current.sinceVisit).toBeNull()
  })

  it('a refresh reports added / updated / removed; an unchanged text reports an empty change', async () => {
    stubFetch(fakeResponse(TWO), fakeResponse(twoRenamed), fakeResponse(twoRenamed))
    const result = await renderLoaded()
    await act(() => result.current.refresh())
    expect(result.current.lastChange).toMatchObject({
      origin: 'network',
      change: { added: [3], updated: [1], removed: [2] },
    })
    const before = result.current.lastChange
    await act(() => result.current.refresh())
    expect(result.current.lastChange).not.toBe(before)
    expect(result.current.lastChange?.change).toEqual({ added: [], updated: [], removed: [] })
    // Only the saved-copy start sets sinceVisit
    expect(result.current.sinceVisit).toBeNull()
  })

  it('the check after an instant start sets sinceVisit; a later refresh keeps it', async () => {
    withIdb()
    await writeCachedCsv(CSV_URL, {
      text: VALID_CSV,
      savedAt: SAVED_AT,
      etag: null,
      lastModified: null,
    })
    stubFetch(fakeResponse(TWO), fakeResponse(csv(VALID_ROW, withId('2'), withId('4'))))
    const { result } = startStore()
    await vi.waitFor(() => expect(rowsOf(result.current)).toHaveLength(2))
    expect(result.current.sinceVisit).toEqual({ added: [2], updated: [], removed: [] })
    await act(() => result.current.refresh())
    expect(result.current.lastChange?.change.added).toEqual([4])
    expect(result.current.sinceVisit).toEqual({ added: [2], updated: [], removed: [] })
  })

  it('a confirmed saved copy sets no sinceVisit', async () => {
    withIdb()
    await writeCachedCsv(CSV_URL, {
      text: VALID_CSV,
      savedAt: SAVED_AT,
      etag: '"v1"',
      lastModified: null,
    })
    stubFetch(notModified())
    const { result } = startStore()
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    await idle()
    await vi.waitFor(() => expect(result.current.lastChange).not.toBeNull())
    expect(result.current.sinceVisit).toBeNull()
  })

  it("opening a file is a replacement (no change); its re-read reports the file's change", async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    let text = TWO
    let lastModified = 1
    const handle = {
      kind: 'file',
      name: 'mine.csv',
      getFile: async () =>
        ({
          name: 'mine.csv',
          type: 'text/csv',
          size: text.length,
          lastModified,
          text: () => Promise.resolve(text),
        }) as unknown as File,
      queryPermission: async () => 'granted' as PermissionState,
    } as unknown as FileSystemFileHandle
    let opened: OpenFileResult | undefined
    await act(async () => {
      opened = await result.current.openFile(await handle.getFile(), handle)
    })
    expect(opened).toMatchObject({ status: 'opened' })
    expect(result.current.lastChange).toBeNull()
    text = csv(VALID_ROW)
    lastModified = 2
    let r: LocalRefreshResult | undefined
    await act(async () => {
      r = await result.current.refreshLocal()
    })
    expect(r).toMatchObject({ kind: 'opened', result: { status: 'opened' } })
    expect(result.current.lastChange).toMatchObject({ origin: 'local', change: { removed: [2] } })
  })

  it('"Use the site\'s data" is a replacement too', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    await act(async () => {
      await result.current.openFile({
        name: 'mine.csv',
        type: 'text/csv',
        size: TWO.length,
        text: () => Promise.resolve(TWO),
      } as unknown as File)
    })
    act(() => result.current.switchToSiteData())
    await vi.waitFor(() =>
      expect(result.current.status === 'ready' && result.current.source.kind).toBe('site')
    )
    await idle()
    // The saved copy's publish replaced the file's rows; the check after it found nothing new
    expect(result.current.sinceVisit).toBeNull()
  })
})

describe('shrink guard (pendingReplace)', () => {
  const library = (n: number) => csv(...Array.from({ length: n }, (_, i) => withId(String(i + 1))))
  const BIG = library(20)
  const SMALL = library(5)
  const fileOf = (text: string, name = 'mine.csv', lastModified = 1) =>
    ({
      name,
      type: 'text/csv',
      size: text.length,
      lastModified,
      text: () => Promise.resolve(text),
    }) as unknown as File

  it('a refresh that loses most shows is held; the saved copy keeps the current text', async () => {
    withIdb()
    stubFetch(fakeResponse(BIG), fakeResponse(SMALL))
    const result = await renderLoaded()
    await idle()
    await act(() => result.current.refresh())
    expect(rowsOf(result.current)).toHaveLength(20)
    expect(result.current.pendingReplace).toEqual({
      name: 'tv_series.csv',
      current: { rows: 20, skipped: 0 },
      next: { rows: 5, skipped: 0 },
      reason: 'fewer-shows',
    })
    await idle()
    expect((await readCachedCsv(CSV_URL))?.text).toBe(BIG)
  })

  it('Load it → the new data and the saved copy', async () => {
    withIdb()
    stubFetch(fakeResponse(BIG), fakeResponse(SMALL))
    const result = await renderLoaded()
    await act(() => result.current.refresh())
    act(() => result.current.acceptPending())
    expect(rowsOf(result.current)).toHaveLength(5)
    expect(result.current.pendingReplace).toBeNull()
    await idle()
    expect((await readCachedCsv(CSV_URL))?.text).toBe(SMALL)
  })

  it('Keep current → nothing changes, and the same text is not asked about again', async () => {
    withIdb()
    stubFetch(fakeResponse(BIG), fakeResponse(SMALL), fakeResponse(SMALL))
    const result = await renderLoaded()
    await act(() => result.current.refresh())
    act(() => result.current.rejectPending())
    expect(result.current.pendingReplace).toBeNull()
    await act(() => result.current.refresh())
    expect(result.current.pendingReplace).toBeNull()
    expect(rowsOf(result.current)).toHaveLength(20)
    await idle()
    expect((await readCachedCsv(CSV_URL))?.text).toBe(BIG)
  })

  it('normal growth or a small loss loads without asking', async () => {
    stubFetch(fakeResponse(BIG), fakeResponse(library(18)))
    const result = await renderLoaded()
    await act(() => result.current.refresh())
    expect(result.current.pendingReplace).toBeNull()
    expect(rowsOf(result.current)).toHaveLength(18)
  })

  it("the user's own open is never held; it also drops a held refresh", async () => {
    withIdb()
    stubFetch(fakeResponse(BIG), fakeResponse(SMALL))
    const result = await renderLoaded()
    await act(() => result.current.refresh())
    expect(result.current.pendingReplace).not.toBeNull()
    let r: OpenFileResult | undefined
    await act(async () => {
      r = await result.current.openFile(fileOf(SMALL))
    })
    expect(r).toMatchObject({ status: 'opened', shows: 5 })
    expect(result.current.pendingReplace).toBeNull()
    expect(rowsOf(result.current)).toHaveLength(5)
  })

  it("a followed file's re-read that shrinks is held; Load it publishes it", async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    let current = fileOf(BIG)
    const handle = {
      kind: 'file',
      name: 'mine.csv',
      getFile: async () => current,
      queryPermission: async () => 'granted' as PermissionState,
    } as unknown as FileSystemFileHandle
    await act(async () => {
      await result.current.openFile(current, handle)
    })
    current = fileOf(SMALL, 'mine.csv', 2)
    let r: LocalRefreshResult | undefined
    await act(async () => {
      r = await result.current.refreshLocal()
    })
    expect(r).toEqual({ kind: 'opened', result: { status: 'held', name: 'mine.csv' } })
    expect(rowsOf(result.current)).toHaveLength(20)
    // Waiting for the answer: the same file isn't re-read
    await act(async () => {
      r = await result.current.refreshLocal()
    })
    expect(r).toEqual({ kind: 'unchanged' })
    act(() => result.current.acceptPending())
    await idle()
    expect(rowsOf(result.current)).toHaveLength(5)
    expect(result.current.source).toMatchObject({ kind: 'local', name: 'mine.csv' })
  })

  it('Load it while another file is being opened: the open wins, the held re-read is dropped', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    let current = fileOf(BIG)
    const handle = {
      kind: 'file',
      name: 'mine.csv',
      getFile: async () => current,
      queryPermission: async () => 'granted' as PermissionState,
    } as unknown as FileSystemFileHandle
    await act(async () => {
      await result.current.openFile(current, handle)
    })
    current = fileOf(SMALL, 'mine.csv', 2)
    await act(() => result.current.refreshLocal())
    expect(result.current.pendingReplace).not.toBeNull()
    // The user opens another file (its read is slow) and answers the notice meanwhile
    const slow = deferred<string>()
    const other = {
      ...fileOf(library(3), 'other.csv'),
      text: () => slow.promise,
    } as unknown as File
    let opening: Promise<OpenFileResult> | undefined
    act(() => {
      opening = result.current.openFile(other)
    })
    expect(result.current.opening).toBe(true)
    act(() => result.current.acceptPending())
    expect(result.current.pendingReplace).toBeNull()
    slow.resolve(library(3))
    let r: OpenFileResult | undefined
    await act(async () => {
      r = await opening
    })
    await idle()
    expect(r).toMatchObject({ status: 'opened', name: 'other.csv', shows: 3 })
    expect(rowsOf(result.current)).toHaveLength(3)
    expect(result.current.source).toMatchObject({ kind: 'local', name: 'other.csv' })
  })
})

describe('a superseded parse stops (its worker is terminated)', () => {
  const bigFile = (name: string) => {
    const text = bigCsv()
    return {
      name,
      type: 'text/csv',
      size: text.length,
      text: () => Promise.resolve(text),
    } as unknown as File
  }

  it("a newer open terminates the first one's worker; only the newer one reports progress", async () => {
    const w = fakeParseWorker({ progress: [0, 30, 70], hold: true })
    vi.stubGlobal('Worker', w.Worker)
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    let first!: Promise<OpenFileResult>
    act(() => {
      first = result.current.openFile(bigFile('first.csv'))
    })
    await vi.waitFor(() => expect(w.created).toHaveLength(1))
    let second!: Promise<OpenFileResult>
    act(() => {
      second = result.current.openFile(bigFile('second.csv'))
    })
    expect(await first).toEqual({ status: 'superseded', name: 'first.csv' })
    expect(w.created[0]?.terminated).toBe(true)
    await vi.waitFor(() => expect(w.created).toHaveLength(2))
    await vi.waitFor(() => expect(result.current.openProgress?.name).toBe('second.csv'))
    // The first worker's held answer arriving late changes nothing; the second one's lands
    w.release()
    w.release()
    expect(await second).toMatchObject({ status: 'opened', name: 'second.csv' })
    expect(result.current.source).toMatchObject({ kind: 'local', name: 'second.csv' })
  })

  it('"Use the site\'s data" during a big parse terminates it and loads the site', async () => {
    withIdb()
    const w = fakeParseWorker({ progress: [0, 30], hold: true })
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    // A small file first, so "Use the site's data" applies
    await act(async () => {
      await result.current.openFile({
        name: 'mine.csv',
        type: 'text/csv',
        size: VALID_CSV.length,
        text: () => Promise.resolve(VALID_CSV),
      } as unknown as File)
    })
    vi.stubGlobal('Worker', w.Worker)
    let pending!: Promise<OpenFileResult>
    act(() => {
      pending = result.current.openFile(bigFile('big.csv'))
    })
    await vi.waitFor(() => expect(w.created).toHaveLength(1))
    act(() => result.current.switchToSiteData())
    expect(await pending).toEqual({ status: 'superseded', name: 'big.csv' })
    expect(w.created[0]?.terminated).toBe(true)
    await vi.waitFor(() =>
      expect(result.current.status === 'ready' && result.current.source.kind).toBe('site')
    )
    expect(result.current.opening).toBe(false)
    expect(result.current.openProgress).toBeNull()
  })

  it('dispose() terminates a running parse', async () => {
    const w = fakeParseWorker({ progress: [0], hold: true })
    vi.stubGlobal('Worker', w.Worker)
    stubFetch(fakeResponse(VALID_CSV))
    const { result, dispose } = startStore()
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    const pending = result.current.openFile(bigFile('big.csv'))
    await vi.waitFor(() => expect(w.created).toHaveLength(1))
    dispose()
    expect(await pending).toEqual({ status: 'superseded', name: 'big.csv' })
    expect(w.created[0]?.terminated).toBe(true)
  })

  it("a boot whose saved copy is still parsing keeps the saved copy when it's superseded", async () => {
    withIdb()
    await writeCachedCsv(CSV_URL, { text: bigCsv(), savedAt: 1, etag: null, lastModified: null })
    const w = fakeParseWorker({ progress: [], hold: true })
    vi.stubGlobal('Worker', w.Worker)
    stubFetch(fakeResponse(VALID_CSV))
    const { result } = startStore()
    await vi.waitFor(() => expect(w.created).toHaveLength(1))
    await result.current.openFile({
      name: 'mine.csv',
      type: 'text/csv',
      size: VALID_CSV.length,
      text: () => Promise.resolve(VALID_CSV),
    } as unknown as File)
    await idle()
    expect(w.created[0]?.terminated).toBe(true)
    // An aborted parse is not a broken saved copy: it is not deleted
    expect((await readCachedCsv(CSV_URL))?.text).toBe(bigCsv())
  })
})

describe('live follow (FileSystemObserver)', () => {
  const TWO = csv(VALID_ROW, withId('2'))
  const THREE = csv(VALID_ROW, withId('2'), withId('3'))

  async function setup() {
    const fake = fakeFileObserver()
    vi.stubGlobal('FileSystemObserver', fake.FileSystemObserver)
    withIdb()
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const { result, dispose } = startStore()
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    const file = { text: TWO, lastModified: 1, permission: 'granted' as PermissionState }
    const getFile = vi.fn(
      async () =>
        ({
          name: 'mine.csv',
          type: 'text/csv',
          size: file.text.length,
          lastModified: file.lastModified,
          text: () => Promise.resolve(file.text),
        }) as unknown as File
    )
    const handle = {
      kind: 'file',
      name: 'mine.csv',
      getFile,
      queryPermission: async () => file.permission,
    } as unknown as FileSystemFileHandle
    await act(async () => {
      await result.current.openFile(await handle.getFile(), handle)
    })
    getFile.mockClear()
    return { fake, result, file, handle, getFile, dispose }
  }

  it('a followed file is watched; a change re-reads it once (debounced)', async () => {
    const { fake, result, file, handle, getFile } = await setup()
    expect(fake.observed()).toEqual([handle])
    file.text = THREE
    file.lastModified = 2
    fake.fire()
    fake.fire()
    await vi.waitFor(() => expect(rowsOf(result.current)).toHaveLength(3), { timeout: 3000 })
    await idle()
    expect(getFile).toHaveBeenCalledOnce()
    expect(result.current.lastChange).toMatchObject({ origin: 'local', change: { added: [3] } })
    // The re-read published a new source object for the same handle: still watched, once
    expect(fake.observed()).toEqual([handle])
  })

  it('losing permission stops watching', async () => {
    const { fake, result, file } = await setup()
    file.permission = 'prompt'
    await act(() => result.current.refreshLocal())
    expect(result.current.source).toMatchObject({ phase: 'needs-permission' })
    expect(fake.observed()).toEqual([])
  })

  it(`"Use the site's data" stops watching`, async () => {
    const { fake, result } = await setup()
    act(() => result.current.switchToSiteData())
    expect(fake.observed()).toEqual([])
  })

  it('dispose() stops watching', async () => {
    const { fake, dispose } = await setup()
    dispose()
    expect(fake.observed()).toEqual([])
  })

  it('without FileSystemObserver nothing is watched (tab-return re-reads only)', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    const handle = {
      kind: 'file',
      name: 'mine.csv',
      getFile: async () =>
        ({
          name: 'mine.csv',
          type: 'text/csv',
          size: TWO.length,
          lastModified: 1,
          text: () => Promise.resolve(TWO),
        }) as unknown as File,
      queryPermission: async () => 'granted' as PermissionState,
    } as unknown as FileSystemFileHandle
    await act(async () => {
      await result.current.openFile(await handle.getFile(), handle)
    })
    expect(result.current.source).toMatchObject({ phase: 'following' })
  })
})

describe('tabs agree on the source (BroadcastChannel)', () => {
  const TWO = csv(VALID_ROW, withId('2'))
  const THREE = csv(VALID_ROW, withId('2'), withId('3'))
  const file = (name: string, text: string) =>
    ({
      name,
      type: 'text/csv',
      size: text.length,
      lastModified: 1,
      text: () => Promise.resolve(text),
    }) as unknown as File

  // Two tabs: one IndexedDB, one channel. Tab A boots first (and saves the site's copy); tab B then
  // starts from that saved copy (its check: unchanged). `more`: the fetches after those two.
  async function twoTabs(...more: FakeResponse[]) {
    withIdb()
    FakeChannel.reset()
    vi.stubGlobal('BroadcastChannel', FakeChannel)
    const fetchFn = stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV), ...more)
    const a = startStore()
    await vi.waitFor(() => expect(a.result.current.status).toBe('ready'))
    await idle()
    const b = startStore()
    await vi.waitFor(() => expect(b.result.current.status).toBe('ready'))
    await idle()
    expect(fetchFn).toHaveBeenCalledTimes(2)
    return { a: a.result, b: b.result, fetchFn }
  }

  it('a file opened in one tab is offered in the other, which keeps its data until it accepts', async () => {
    const { a, b } = await twoTabs()
    const before = rowsOf(b.current)
    await act(() => a.current.openFile(file('mine.csv', TWO)))
    expect(b.current.sourceOffer).toEqual({ kind: 'local', name: 'mine.csv' })
    expect(b.current.source).toMatchObject({ kind: 'site' })
    expect(rowsOf(b.current)).toBe(before)
    act(() => b.current.acceptSourceOffer())
    await idle()
    expect(b.current.sourceOffer).toBeNull()
    expect(b.current.source).toMatchObject({ kind: 'local', name: 'mine.csv', phase: 'ready' })
    expect(rowsOf(b.current)).toHaveLength(2)
    // A source choice: no "what changed" for it
    expect(b.current.lastChange).toBeNull()
  })

  it('back to the site in one tab: the other says its file is no longer remembered and offers the site', async () => {
    const { a, b, fetchFn } = await twoTabs()
    await act(() => a.current.openFile(file('mine.csv', TWO)))
    act(() => b.current.acceptSourceOffer())
    await idle()
    act(() => a.current.switchToSiteData())
    await idle()
    // Announced at once (the file is forgotten at once; tab A's Undo would open it again)
    expect(b.current.sourceOffer).toEqual({ kind: 'site', forgotten: 'mine.csv' })
    expect(rowsOf(b.current)).toHaveLength(2)
    act(() => b.current.acceptSourceOffer())
    await vi.waitFor(() => expect(b.current.status).toBe('ready'))
    await idle()
    expect(b.current.source).toMatchObject({ kind: 'site' })
    expect(rowsOf(b.current)).toHaveLength(1)
    expect(b.current.sourceOffer).toBeNull()
    // Each tab checked its saved copy with the server; nothing else was fetched
    expect(fetchFn).toHaveBeenCalledTimes(4)
  })

  it("accepted during the first site load, with the file gone meanwhile: the site's load starts again", async () => {
    withIdb()
    FakeChannel.reset()
    vi.stubGlobal('BroadcastChannel', FakeChannel)
    const slow = deferred<FakeResponse>()
    // Tab B's first load hangs; tab A loads (and saves the copy); B's restart reads that copy and
    // checks it (304)
    const fetchFn = stubFetch(slow.promise, fakeResponse(VALID_CSV), notModified())
    const b = startStore().result
    await vi.waitFor(() => expect(fetchFn).toHaveBeenCalledTimes(1))
    const a = startStore().result
    await vi.waitFor(() => expect(a.current.status).toBe('ready'))
    await idle()
    await act(() => a.current.openFile(file('mine.csv', TWO)))
    expect(b.current.sourceOffer).toEqual({ kind: 'local', name: 'mine.csv' })
    await deleteLocalSource()
    act(() => b.current.acceptSourceOffer())
    await vi.waitFor(() => expect(b.current.status).toBe('ready'))
    await idle()
    expect(b.current.source).toMatchObject({ kind: 'site' })
    expect(rowsOf(b.current)).toHaveLength(1)
  })

  it("dismissed, or answered by the tab's own choice: the offer goes", async () => {
    const { a, b } = await twoTabs()
    await act(() => a.current.openFile(file('mine.csv', TWO)))
    act(() => b.current.dismissSourceOffer())
    expect(b.current.sourceOffer).toBeNull()
    expect(b.current.source).toMatchObject({ kind: 'site' })
    await act(() => a.current.openFile(file('other.csv', THREE)))
    expect(b.current.sourceOffer).toEqual({ kind: 'local', name: 'other.csv' })
    await act(() => b.current.openFile(file('mine.csv', TWO)))
    expect(b.current.sourceOffer).toBeNull()
    // …and the other tab is offered that one in turn
    expect(a.current.sourceOffer).toEqual({ kind: 'local', name: 'mine.csv' })
  })

  it("a followed file's re-read isn't announced", async () => {
    const { a, b } = await twoTabs()
    let text = TWO
    let modified = 1
    const handle = {
      kind: 'file',
      name: 'mine.csv',
      getFile: async () => ({ ...file('mine.csv', text), lastModified: modified }) as File,
      queryPermission: async () => 'granted' as PermissionState,
      requestPermission: async () => 'granted' as PermissionState,
    } as unknown as FileSystemFileHandle
    await act(async () => a.current.openFile(await handle.getFile(), handle))
    act(() => b.current.dismissSourceOffer())
    text = THREE
    modified = 2
    await act(() => a.current.refreshLocal())
    await idle()
    expect(rowsOf(a.current)).toHaveLength(3)
    expect(b.current.sourceOffer).toBeNull()
  })

  it('a refresh in one tab reaches the other through the saved copy, without its own download', async () => {
    const { a, b, fetchFn } = await twoTabs(fakeResponse(THREE))
    await act(() => a.current.refresh())
    await idle()
    await vi.waitFor(() => expect(rowsOf(b.current)).toHaveLength(3))
    await idle()
    expect(fetchFn).toHaveBeenCalledTimes(3)
    expect(b.current.lastChange).toMatchObject({ change: { added: [2, 3] } })
    // Adopted, not saved again — so not announced back: tab A's data is its own refresh's
    expect(rowsOf(a.current)).toHaveLength(3)
    expect(a.current.lastChange).toMatchObject({ change: { added: [2, 3] } })
  })

  it('a tab on a file ignores a newly saved site copy', async () => {
    const { a, b } = await twoTabs(fakeResponse(THREE))
    await act(() => b.current.openFile(file('mine.csv', TWO)))
    await act(() => a.current.refresh())
    await idle()
    expect(b.current.source).toMatchObject({ kind: 'local', name: 'mine.csv' })
    expect(rowsOf(b.current)).toHaveLength(2)
  })

  it('without BroadcastChannel nothing is offered', async () => {
    withIdb()
    vi.stubGlobal('BroadcastChannel', undefined)
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const a = startStore()
    await vi.waitFor(() => expect(a.result.current.status).toBe('ready'))
    const b = startStore()
    await vi.waitFor(() => expect(b.result.current.status).toBe('ready'))
    await act(() => a.result.current.openFile(file('mine.csv', TWO)))
    await idle()
    expect(b.result.current.sourceOffer).toBeNull()
  })
})

describe('a CSV opened from the OS (installed app, launchQueue)', () => {
  const launchHandle = (name: string, text: string) =>
    ({
      kind: 'file',
      name,
      getFile: async () => new NodeFile([text], name, { type: 'text/csv' }) as unknown as File,
      queryPermission: async () => 'granted' as PermissionState,
    }) as unknown as FileSystemFileHandle
  // The browser's queue: the consumer the store sets, called by the test as the browser would
  function fakeLaunchQueue() {
    let consumer: ((params: { files: FileSystemHandle[] }) => void) | null = null
    vi.stubGlobal('launchQueue', {
      setConsumer: (c: typeof consumer) => {
        consumer = c
      },
    })
    return {
      launch: (handle: FileSystemFileHandle) => consumer?.({ files: [handle] }),
    }
  }
  afterEach(() => {
    window.history.replaceState(null, '', '/')
  })

  it('a launch at start opens that file (followed) instead of the remembered one; the query goes', async () => {
    withIdb()
    const TWO = csv(VALID_ROW, withId('2'))
    await writeLocalSource({ name: 'remembered.csv', size: 1, openedAt: 1, text: VALID_CSV })
    const fetchFn = stubFetch()
    window.history.replaceState(null, '', '/shows?launch=file&sort=name')
    const queue = fakeLaunchQueue()
    const { result } = startStore()
    // The query is consumed at once (the router never sees it); other parameters stay
    expect(window.location.search).toBe('?sort=name')
    queue.launch(launchHandle('launched.csv', TWO))
    await vi.waitFor(() => expect(result.current.status).toBe('ready'))
    await idle()
    expect(result.current.source).toMatchObject({
      kind: 'local',
      name: 'launched.csv',
      phase: 'following',
    })
    expect(rowsOf(result.current)).toHaveLength(2)
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('without the launch query, a queued launch waits for boot to finish, then opens', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    const queue = fakeLaunchQueue()
    const result = await renderLoaded()
    expect(result.current.source).toMatchObject({ kind: 'site' })
    queue.launch(launchHandle('later.csv', csv(VALID_ROW, withId('2'), withId('3'))))
    await vi.waitFor(() =>
      expect(result.current.source).toMatchObject({ kind: 'local', name: 'later.csv' })
    )
    expect(rowsOf(result.current)).toHaveLength(3)
  })

  it("a launched file that can't be used keeps the data and says why (launchFailed)", async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    const queue = fakeLaunchQueue()
    const result = await renderLoaded()
    queue.launch(launchHandle('broken.csv', 'ID,Title\n1,Show A'))
    await vi.waitFor(() =>
      expect(result.current.launchFailed).toMatchObject({
        name: 'broken.csv',
        reason: expect.stringMatching(/missing required columns/),
      })
    )
    expect(result.current.source).toMatchObject({ kind: 'site' })
    expect(rowsOf(result.current)).toHaveLength(1)
  })
})

describe(`undo "Use the site's data"; the Recent list`, () => {
  const TWO = csv(VALID_ROW, withId('2'))
  const THREE = csv(VALID_ROW, withId('2'), withId('3'))
  const fileOf = (name: string, text: string) =>
    new NodeFile([text], name, { type: 'text/csv', lastModified: 1 }) as unknown as File

  it('Undo opens the forgotten file again from its kept copy; it is remembered again', async () => {
    withIdb()
    // The kept copy comes back as Node's Blob: rebuilt with Node's File (see the Recent test)
    vi.stubGlobal('File', NodeFile)
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    await act(() => result.current.openFile(fileOf('mine.csv', TWO)))
    await idle()
    act(() => result.current.switchToSiteData())
    await vi.waitFor(() => expect(rowsOf(result.current)).toHaveLength(1))
    act(() => result.current.undoSwitch())
    await vi.waitFor(() =>
      expect(result.current.source).toMatchObject({ kind: 'local', name: 'mine.csv' })
    )
    expect(rowsOf(result.current)).toHaveLength(2)
    await idle()
    expect(await readLocalSource()).toMatchObject({ name: 'mine.csv' })
  })

  it("the file is forgotten at once: a reload right after starts on the site's data", async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    await act(() => result.current.openFile(fileOf('mine.csv', TWO)))
    act(() => result.current.switchToSiteData())
    await idle()
    expect(await readLocalSource()).toBeNull()
    // Another store over the same IndexedDB = the page reloaded
    const reloaded = startStore().result
    await vi.waitFor(() => expect(rowsOf(reloaded.current)).toHaveLength(1))
    expect(reloaded.current.source).toMatchObject({ kind: 'site' })
  })

  it('once the Undo offer closed, Undo does nothing', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    await act(() => result.current.openFile(fileOf('mine.csv', TWO)))
    act(() => result.current.switchToSiteData())
    act(() => result.current.confirmForget())
    act(() => result.current.undoSwitch())
    await idle()
    expect(result.current.source).toMatchObject({ kind: 'site' })
  })

  it('another file opened right after is remembered (the forget runs first)', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    await act(() => result.current.openFile(fileOf('mine.csv', TWO)))
    act(() => result.current.switchToSiteData())
    await act(() => result.current.openFile(fileOf('other.csv', THREE)))
    await idle()
    expect(await readLocalSource()).toMatchObject({ name: 'other.csv' })
  })

  it('Recent lists the files opened (newest first) and reopens one from its stored copy', async () => {
    withIdb()
    // The stored copy comes back as Node's Blob: rebuild it with Node's File (jsdom's own File
    // would read a foreign Blob as "[object Blob]"; a browser has one kind)
    vi.stubGlobal('File', NodeFile)
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    await act(() => result.current.openFile(fileOf('a.csv', TWO)))
    await act(() => result.current.openFile(fileOf('b.csv', THREE)))
    await idle()
    expect(result.current.recentFiles.map((f) => f.name)).toEqual(['b.csv', 'a.csv'])
    const a = result.current.recentFiles[1]
    let r: OpenFileResult | undefined
    await act(async () => {
      r = await result.current.openRecent(a?.id ?? -1)
    })
    expect(r).toMatchObject({ status: 'opened', name: 'a.csv', shows: 2 })
    expect(result.current.source).toMatchObject({ kind: 'local', name: 'a.csv', phase: 'ready' })
    await idle()
    expect(result.current.recentFiles.map((f) => f.name)).toEqual(['a.csv', 'b.csv'])
    // An entry that's gone says so
    await act(async () => {
      r = await result.current.openRecent(-1)
    })
    expect(r).toMatchObject({ status: 'failed' })
  })
})
