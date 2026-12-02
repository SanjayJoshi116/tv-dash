// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { useTvDataSource } from './useTvDataSource'
import { createTvDataStore } from '../data/tvDataStore'
import { VALID_CSV, VALID_ROW, csv, withId } from '../utils/parseSeriesCsv.fixture'
import { parseSeriesCsv } from '../utils/parseSeriesCsv'
import { CSV_URL } from '../constants/paths'
import type { TvDataState } from '../context/useTvDataContext'
import { IDBFactory } from 'fake-indexeddb'
import { readCachedCsv, readLocalSource, writeCachedCsv, writeLocalSource } from '../utils/csvCache'

// A fresh in-memory IndexedDB per test (tests without it run with no cache)
const withIdb = () => vi.stubGlobal('indexedDB', new IDBFactory())

// Parsing rules live in parseSeriesCsv.test.ts — these cover the fetch lifecycle only.

function fakeResponse(body: string, status = 200, statusText = status >= 200 && status < 300 ? 'OK' : 'Error') {
  const ok = status >= 200 && status < 300
  return { ok, status, statusText, text: () => Promise.resolve(body) }
}

function stubFetch(...responses: ReturnType<typeof fakeResponse>[]) {
  const fn = vi.fn()
  responses.forEach(r => fn.mockResolvedValueOnce(r))
  vi.stubGlobal('fetch', fn)
  return fn
}

// The rows of a ready state; [] otherwise (the old `data` field)
const rowsOf = (s: TvDataState) => (s.status === 'ready' ? s.data : [])
const errorOf = (s: TvDataState) => (s.status === 'error' ? s.error : null)

async function renderLoaded() {
  const hook = renderHook(() => useTvDataSource())
  await waitFor(() => expect(hook.result.current.status).not.toBe('loading'))
  return hook.result
}

// A fetch whose response is released manually — for racing a slow request against a newer one
function deferredFetchResponse() {
  let release!: (r: ReturnType<typeof fakeResponse>) => void
  const promise = new Promise<ReturnType<typeof fakeResponse>>(r => { release = r })
  return { promise, release }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals() // restoreAllMocks doesn't undo stubGlobal
  vi.useRealTimers()
})

describe('useTvDataSource', () => {
  it('starts in loading state', () => {
    stubFetch(fakeResponse(VALID_CSV))
    const { result } = renderHook(() => useTvDataSource())
    expect(result.current.status).toBe('loading')
    expect(result.current).not.toHaveProperty('data')
  })

  it('parses CSV and sets data on success', async () => {
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    expect(result.current.status).toBe('ready')
    expect(rowsOf(result.current).map(s => s.name)).toEqual(['Breaking Bad'])
    // CSV_URL under Vite's base — '/' in tests, as in a root deploy
    expect(fetchFn).toHaveBeenCalledWith(CSV_URL, expect.anything())
    expect(CSV_URL).toBe('/tv_series.csv')
  })

  it('classifies a 404 with an empty status text as http, without a dangling colon', async () => {
    stubFetch(fakeResponse('Not Found', 404, ''))
    const result = await renderLoaded()
    expect(errorOf(result.current)).toEqual({ kind: 'http', status: 404, message: 'HTTP 404 Not Found' })
    expect(result.current).not.toHaveProperty('data')
  })

  it('classifies a server error as http with its status (after the automatic retries)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const boom = () => fakeResponse('boom', 500, 'Internal Server Error')
    stubFetch(boom(), boom(), boom())
    const { result } = renderHook(() => useTvDataSource())
    await act(() => vi.advanceTimersByTimeAsync(4_000))
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(errorOf(result.current)).toMatchObject({ kind: 'http', status: 500 })
  })

  it('classifies a rejected request as network (after the automatic retries)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    const { result } = renderHook(() => useTvDataSource())
    await act(() => vi.advanceTimersByTimeAsync(4_000))
    await waitFor(() => expect(result.current.status).toBe('error'))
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
    expect(result.current.warnings).toEqual([expect.objectContaining({ record: 2, reason: 'field-count' })])
    expect(warn).toHaveBeenCalledOnce()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('skipped record 2'))
  })

  it('exposes refetch that resets error and retries', async () => {
    stubFetch(fakeResponse('', 404), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    expect(result.current.status).toBe('error')
    act(() => result.current.refetch())
    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(rowsOf(result.current)).toHaveLength(1))
    expect(result.current.status).toBe('ready')
  })

  it('clears previous data when a refetch fails', async () => {
    stubFetch(fakeResponse(VALID_CSV), fakeResponse('', 404))
    const result = await renderLoaded()
    expect(rowsOf(result.current)).toHaveLength(1)
    act(() => result.current.refetch())
    await waitFor(() => expect(errorOf(result.current)).toMatchObject({ kind: 'http', status: 404 }))
    expect(result.current.warnings).toEqual([])
  })

  it('classifies a timeout', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    // Never resolves on its own — only rejects when the hook's timeout aborts the signal
    vi.stubGlobal('fetch', vi.fn((_url: string, { signal }: { signal: AbortSignal }) =>
      new Promise((_, reject) => signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError'))))))
    const { result } = renderHook(() => useTvDataSource())
    await act(() => vi.advanceTimersByTimeAsync(10_000))
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(errorOf(result.current)).toMatchObject({ kind: 'timeout' })
  })

  it('ignores a slow response superseded by a refetch', async () => {
    const slow = deferredFetchResponse()
    const fetchFn = vi.fn()
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce(fakeResponse(VALID_CSV))
    vi.stubGlobal('fetch', fetchFn)
    const { result } = renderHook(() => useTvDataSource())
    act(() => result.current.refetch())
    await waitFor(() => expect(rowsOf(result.current)).toHaveLength(1))
    // First request finally answers with 2 rows — must be discarded
    await act(async () => { slow.release(fakeResponse(csv(VALID_ROW, withId('2')))) })
    expect(rowsOf(result.current)).toHaveLength(1)
    expect(result.current.status).toBe('ready')
  })

  it('does not fetch when refetch is called after unmount', async () => {
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const { result, unmount } = renderHook(() => useTvDataSource())
    await waitFor(() => expect(result.current.status).toBe('ready'))
    const { refetch } = result.current
    unmount()
    refetch()
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })
})

describe('refresh (background reload)', () => {
  it('success replaces data + loadedAt without a loading state', async () => {
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(csv(VALID_ROW, withId('2'))))
    const result = await renderLoaded()
    const first = result.current.loadedAt
    expect(first).not.toBeNull()
    let ok: boolean | undefined
    await act(async () => { ok = await result.current.refresh() })
    expect(ok).toBe(true)
    expect(result.current.status).toBe('ready')
    expect(rowsOf(result.current)).toHaveLength(2)
    expect(result.current.loadedAt!).toBeGreaterThanOrEqual(first!)
    expect(result.current.refreshing).toBe(false)
  })

  it('failure keeps the data and sets no error', async () => {
    stubFetch(fakeResponse(VALID_CSV), fakeResponse('boom', 500))
    const result = await renderLoaded()
    let ok: boolean | undefined
    await act(async () => { ok = await result.current.refresh() })
    expect(ok).toBe(false)
    expect(result.current.status).toBe('ready')
    expect(rowsOf(result.current).map(s => s.name)).toEqual(['Breaking Bad'])
  })

  it('a second refresh while one runs shares it (one fetch)', async () => {
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    const slow = deferredFetchResponse()
    fetchFn.mockReturnValueOnce(slow.promise)
    let a!: Promise<boolean>
    let b!: Promise<boolean>
    act(() => { a = result.current.refresh(); b = result.current.refresh() })
    expect(a).toBe(b)
    expect(result.current.refreshing).toBe(true)
    await act(async () => { slow.release(fakeResponse(VALID_CSV)); await a })
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })

  it('refetch after a refresh still clears data on error', async () => {
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV), fakeResponse('x', 404))
    const result = await renderLoaded()
    await act(async () => { await result.current.refresh() })
    act(() => result.current.refetch())
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current).not.toHaveProperty('data')
  })

  it('refresh after unmount is a no-op', async () => {
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const hook = renderHook(() => useTvDataSource())
    await waitFor(() => expect(hook.result.current.status).toBe('ready'))
    const { refresh } = hook.result.current
    hook.unmount()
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
    await new Promise(r => setTimeout(r, 5))
    await act(async () => { expect(await result.current.refresh()).toBe(true) })
    expect(rowsOf(result.current)).toBe(before)
    expect(result.current.loadedAt!).toBeGreaterThan(firstLoaded)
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
      await act(async () => { expect(await result.current.refresh()).toBe(false) })
    }
    expect(rowsOf(result.current)).toBe(before)
    expect(result.current.loadedAt).toBe(loaded)
  })
})

describe('conditional refresh', () => {
  const withHeaders = (r: ReturnType<typeof fakeResponse>, headers: Record<string, string>) =>
    ({ ...r, headers: new Headers(headers) })
  const notModified = () => ({ ok: false, status: 304, statusText: 'Not Modified', text: () => Promise.resolve('') })

  it('sends the validators of the current data and treats 304 as unchanged', async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(withHeaders(fakeResponse(VALID_CSV), { ETag: '"v1"', 'Last-Modified': 'Tue, 01 Dec 2026 10:00:00 GMT' }))
      .mockResolvedValueOnce(notModified())
    vi.stubGlobal('fetch', fetchFn)
    const result = await renderLoaded()
    const before = rowsOf(result.current)
    const firstLoaded = result.current.loadedAt!
    await new Promise(r => setTimeout(r, 5))
    await act(async () => { expect(await result.current.refresh()).toBe(true) })
    const init = fetchFn.mock.calls[1][1] as RequestInit
    expect(init.headers).toEqual({ 'If-None-Match': '"v1"', 'If-Modified-Since': 'Tue, 01 Dec 2026 10:00:00 GMT' })
    expect(rowsOf(result.current)).toBe(before)
    expect(result.current.loadedAt!).toBeGreaterThan(firstLoaded)
  })

  it('sends no conditional headers when the server gave no validators', async () => {
    const fetchFn = stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    await act(async () => { await result.current.refresh() })
    expect((fetchFn.mock.calls[1][1] as RequestInit).headers).toEqual({})
  })

  it('the full load stays unconditional', async () => {
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    await renderLoaded()
    expect((fetchFn.mock.calls[0][1] as RequestInit).headers).toBeUndefined()
  })

  it('a 304 with no data held is a failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(fakeResponse('', 404)).mockResolvedValueOnce(notModified()))
    const result = await renderLoaded()
    expect(result.current.status).toBe('error')
    await act(async () => { expect(await result.current.refresh()).toBe(false) })
  })
})

describe('web page instead of the CSV (SPA host fallback)', () => {
  const PAGE = '<!doctype html>\n<html><head><title>TV</title></head><body><div id="root"></div></body></html>'

  it('a 200 with index.html is a "not found" http error, marked as a web page', async () => {
    stubFetch(fakeResponse(PAGE))
    const result = await renderLoaded()
    expect(errorOf(result.current)).toEqual({
      kind: 'http', status: 404, message: 'HTTP 404 Not Found (the server answered with a web page)', webPage: true,
    })
  })

  it('also with a BOM, leading whitespace and upper case', async () => {
    stubFetch(fakeResponse('\uFEFF \n<!DOCTYPE HTML><html></html>'))
    const result = await renderLoaded()
    expect(errorOf(result.current)).toMatchObject({ kind: 'http', status: 404, webPage: true })
  })

  it('a real CSV labelled text/html still loads (content decides, not the header)', async () => {
    stubFetch({ ...fakeResponse(VALID_CSV), headers: new Headers({ 'Content-Type': 'text/html' }) } as ReturnType<typeof fakeResponse>)
    const result = await renderLoaded()
    expect(result.current.status).toBe('ready')
  })

  it('a background refresh that gets a web page fails and keeps the data', async () => {
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(PAGE))
    const result = await renderLoaded()
    const before = rowsOf(result.current)
    await act(async () => { expect(await result.current.refresh()).toBe(false) })
    expect(result.current.status).toBe('ready')
    expect(rowsOf(result.current)).toBe(before)
  })

  it('a web page answering the check of the saved copy flags it as possibly out of date', async () => {
    withIdb()
    await writeCachedCsv(CSV_URL, { text: VALID_CSV, savedAt: 1, etag: null, lastModified: null })
    stubFetch(fakeResponse(PAGE))
    const { result } = renderHook(() => useTvDataSource())
    await waitFor(() => expect(result.current.revalidateFailed).toBe(true))
    expect(result.current.status).toBe('ready')
  })
})

describe('HTTP cache mode', () => {
  it('the full load and Retry revalidate (no-cache); refresh bypasses the cache with its own validators (no-store)', async () => {
    const fetchFn = stubFetch(fakeResponse('missing', 404), fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    expect((fetchFn.mock.calls[0][1] as RequestInit).cache).toBe('no-cache')
    act(() => result.current.refetch())
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect((fetchFn.mock.calls[1][1] as RequestInit).cache).toBe('no-cache')
    await act(async () => { await result.current.refresh() })
    expect((fetchFn.mock.calls[2][1] as RequestInit).cache).toBe('no-store')
  })
})

describe('load timing', () => {
  // Every measure recorded, by name → its detail
  function spyMeasures() {
    const spy = vi.spyOn(performance, 'measure')
    const calls = () => spy.mock.calls.map(([name, opts]) => ({ name, detail: (opts as PerformanceMeasureOptions | undefined)?.detail }))
    return { spy, calls, named: (n: string) => calls().filter(c => c.name === n) }
  }

  it('a network load records a fetch and a parse measure and exposes the durations', async () => {
    const m = spyMeasures()
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    expect(m.named('tvdash:fetch')).toHaveLength(1)
    expect(m.named('tvdash:parse')).toEqual([
      { name: 'tvdash:parse', detail: { origin: 'network', worker: false, bytes: VALID_CSV.length } },
    ])
    expect(result.current.loadTiming).toMatchObject({ origin: 'network', worker: false })
    expect(result.current.loadTiming!.parseMs).not.toBeNull()
  })

  it('a 304 refresh records the request only', async () => {
    const headers = new Headers({ ETag: '"v1"' })
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ...fakeResponse(VALID_CSV), headers })
      .mockResolvedValueOnce({ ok: false, status: 304, statusText: 'Not Modified', text: () => Promise.resolve('') }))
    const result = await renderLoaded()
    const m = spyMeasures()
    await act(async () => { await result.current.refresh() })
    expect(m.named('tvdash:fetch')).toHaveLength(1)
    expect(m.named('tvdash:parse')).toHaveLength(0)
    expect(result.current.loadTiming).toMatchObject({ origin: 'network', parseMs: null })
  })

  it('a failed or superseded load records nothing', async () => {
    const m = spyMeasures()
    const slow = deferredFetchResponse()
    vi.stubGlobal('fetch', vi.fn()
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce(fakeResponse('', 404)))
    const { result } = renderHook(() => useTvDataSource())
    act(() => result.current.refetch())
    await waitFor(() => expect(result.current.status).toBe('error'))
    await act(async () => { slow.release(fakeResponse(VALID_CSV)) })
    expect(m.named('tvdash:fetch')).toHaveLength(0)
    expect(m.named('tvdash:parse')).toHaveLength(0)
    expect(result.current.loadTiming).toBeNull()
  })

  it('the saved copy and an opened file are labelled by origin', async () => {
    withIdb()
    await writeCachedCsv(CSV_URL, { text: VALID_CSV, savedAt: 1, etag: null, lastModified: null })
    const m = spyMeasures()
    stubFetch(fakeResponse(VALID_CSV))
    const { result } = renderHook(() => useTvDataSource())
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(m.named('tvdash:fetch')[0].detail).toMatchObject({ origin: 'cache' })
    const text = csv(VALID_ROW, withId('2'))
    const file = { name: 'mine.csv', type: 'text/csv', size: text.length, text: () => Promise.resolve(text) } as unknown as File
    await act(async () => { await result.current.openFile(file) })
    expect(result.current.loadTiming).toMatchObject({ origin: 'local' })
    expect(m.named('tvdash:parse').slice(-1)[0].detail).toMatchObject({ origin: 'local', bytes: text.length })
  })

  it('a browser without performance.measure loads normally', async () => {
    vi.spyOn(performance, 'measure').mockImplementation(() => { throw new TypeError('unsupported') })
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    expect(result.current.status).toBe('ready')
  })
})

describe('automatic retries of the full load', () => {
  const boom = (status = 503) => fakeResponse('boom', status)
  // Every status the hook went through, in render order
  function renderRecording() {
    const statuses: string[] = []
    const hook = renderHook(() => {
      const state = useTvDataSource()
      statuses.push(state.status)
      return state
    })
    return { ...hook, statuses }
  }

  it('a network error then a success: the data appears and no error was ever shown', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const fetchFn = vi.fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(fakeResponse(VALID_CSV))
    vi.stubGlobal('fetch', fetchFn)
    const { result, statuses } = renderRecording()
    await act(() => vi.advanceTimersByTimeAsync(1_000))
    await waitFor(() => expect(result.current.status).toBe('ready'))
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
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(fetchFn).toHaveBeenCalledTimes(3)
    expect(errorOf(result.current)).toMatchObject({ kind: 'http', status: 503 })
  })

  it.each([
    ['not found', () => fakeResponse('', 404)],
    ['another 4xx', () => fakeResponse('', 403)],
    ['a web page', () => fakeResponse('<!doctype html><html></html>')],
    ['a file that cannot be read', () => fakeResponse('ID,Title\n1,A')],
  ])('%s fails after a single request', async (_label, response) => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const fetchFn = stubFetch(response(), fakeResponse(VALID_CSV))
    const { result } = renderRecording()
    await waitFor(() => expect(result.current.status).toBe('error'))
    await act(() => vi.advanceTimersByTimeAsync(5_000))
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('a timeout is not retried', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const fetchFn = vi.fn((_url: string, { signal }: { signal: AbortSignal }) =>
      new Promise((_, reject) => signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))))
    vi.stubGlobal('fetch', fetchFn)
    const { result } = renderRecording()
    await act(() => vi.advanceTimersByTimeAsync(10_000))
    await waitFor(() => expect(result.current.status).toBe('error'))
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
    await waitFor(() => expect(result.current.status).toBe('error'))
    await act(() => vi.advanceTimersByTimeAsync(5_000))
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('Retry during the wait replaces the pending retry (no extra request from the old load)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const fetchFn = stubFetch(boom(), fakeResponse(VALID_CSV))
    const { result } = renderRecording()
    await act(() => vi.advanceTimersByTimeAsync(0))
    act(() => result.current.refetch())
    await waitFor(() => expect(result.current.status).toBe('ready'))
    await act(() => vi.advanceTimersByTimeAsync(5_000))
    expect(fetchFn).toHaveBeenCalledTimes(2)
    expect(result.current.status).toBe('ready')
  })

  it('unmounting during the wait cancels the retry', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const fetchFn = stubFetch(boom(), fakeResponse(VALID_CSV))
    const { unmount } = renderRecording()
    await act(() => vi.advanceTimersByTimeAsync(0))
    unmount()
    await act(() => vi.advanceTimersByTimeAsync(5_000))
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('opening a local file during the wait cancels the retry', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const fetchFn = stubFetch(boom(), fakeResponse(VALID_CSV))
    const { result } = renderRecording()
    await act(() => vi.advanceTimersByTimeAsync(0))
    const text = csv(VALID_ROW, withId('2'))
    const local = { name: 'mine.csv', type: 'text/csv', size: text.length, text: () => Promise.resolve(text) } as unknown as File
    await act(async () => { await result.current.openFile(local) })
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
    const slow = deferredFetchResponse()
    vi.stubGlobal('fetch', vi.fn().mockReturnValueOnce(slow.promise))
    const { result } = renderHook(() => useTvDataSource())
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(rowsOf(result.current)).toHaveLength(1)
    expect(result.current).toMatchObject({ revalidateFailed: false, loadedAt: SAVED_AT })
    await act(async () => { slow.release(fakeResponse(csv(VALID_ROW, withId('2')))) })
    await waitFor(() => expect(rowsOf(result.current)).toHaveLength(2))
    expect(result.current.loadedAt!).toBeGreaterThan(SAVED_AT)
    await waitFor(async () => expect((await readCachedCsv(CSV_URL))?.text).toBe(csv(VALID_ROW, withId('2'))))
  })

  it('revalidates with the saved validators; 304 confirms the same rows', async () => {
    withIdb()
    await save(VALID_CSV, '"v1"')
    const fetchFn = vi.fn().mockResolvedValueOnce({ ok: false, status: 304, statusText: 'Not Modified', text: () => Promise.resolve('') })
    vi.stubGlobal('fetch', fetchFn)
    const { result } = renderHook(() => useTvDataSource())
    await waitFor(() => expect(result.current.status).toBe('ready'))
    const rows = rowsOf(result.current)
    await waitFor(() => expect(result.current.loadedAt!).toBeGreaterThan(SAVED_AT))
    expect((fetchFn.mock.calls[0][1] as RequestInit).headers).toEqual({ 'If-None-Match': '"v1"' })
    expect(rowsOf(result.current)).toBe(rows)
  })

  it('a failed check keeps the saved data and flags it; a later success clears the flag', async () => {
    withIdb()
    await save(VALID_CSV)
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(fakeResponse('boom', 500))
      .mockResolvedValueOnce(fakeResponse(VALID_CSV)))
    const { result } = renderHook(() => useTvDataSource())
    await waitFor(() => expect(result.current.revalidateFailed).toBe(true))
    expect(result.current.status).toBe('ready')
    expect(rowsOf(result.current)).toHaveLength(1)
    await act(async () => { expect(await result.current.refresh()).toBe(true) })
    expect(result.current.revalidateFailed).toBe(false)
  })

  it('a saved copy that no longer parses is ignored: the normal load runs', async () => {
    withIdb()
    await save('TV ID,Name\n1,"unclosed')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(fakeResponse(VALID_CSV)))
    const { result } = renderHook(() => useTvDataSource())
    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.loadedAt).not.toBe(SAVED_AT)
    await waitFor(async () => expect((await readCachedCsv(CSV_URL))?.text).toBe(VALID_CSV))
  })

  it('a successful full load saves the copy', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    await renderLoaded()
    await waitFor(async () => expect((await readCachedCsv(CSV_URL))?.text).toBe(VALID_CSV))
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
    await act(async () => { res = await result.current.openFile(file(TWO)) })
    expect(res).toEqual({ ok: true, name: 'mine.csv', shows: 2, remembered: true })
    expect(result.current.status).toBe('ready')
    expect(rowsOf(result.current)).toHaveLength(2)
    expect(result.current.source).toMatchObject({ kind: 'local', name: 'mine.csv', size: TWO.length })
    expect((await readLocalSource())?.text).toBe(TWO)
    await act(async () => { expect(await result.current.refresh()).toBe(false) })
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('a remembered file is used at boot without requesting the site CSV', async () => {
    withIdb()
    await writeLocalSource({ name: 'mine.csv', size: TWO.length, openedAt: 42, text: TWO })
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    expect(rowsOf(result.current)).toHaveLength(2)
    expect(result.current.source).toEqual({ kind: 'local', name: 'mine.csv', size: TWO.length, openedAt: 42, follow: 'none' })
    expect(result.current.loadedAt).toBe(42)
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('a remembered file that no longer parses is forgotten: the site CSV loads', async () => {
    withIdb()
    await writeLocalSource({ name: 'bad.csv', size: 5, openedAt: 1, text: 'ID,Title\n1,A' })
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    expect(result.current.source).toEqual({ kind: 'site' })
    expect(rowsOf(result.current)).toHaveLength(1)
    await waitFor(async () => expect(await readLocalSource()).toBeNull())
  })

  it('an unusable file keeps the data and the source', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    const before = rowsOf(result.current)
    const tryOpen = async (f: File) => {
      let r: Awaited<ReturnType<typeof result.current.openFile>> | undefined
      await act(async () => { r = await result.current.openFile(f) })
      return r!
    }
    expect(await tryOpen(file('ID,Title\n1,A'))).toMatchObject({ ok: false, reason: expect.stringContaining('missing required columns') })
    expect(await tryOpen(file(VALID_CSV, 'notes.txt', 'text/plain'))).toMatchObject({ ok: false, reason: 'it is not a CSV file' })
    const huge = { ...file(VALID_CSV), size: 21 * 1024 * 1024 } as File
    expect(await tryOpen(huge)).toMatchObject({ ok: false, reason: 'it is larger than 20 MB' })
    expect(rowsOf(result.current)).toBe(before)
    expect(result.current.source).toEqual({ kind: 'site' })
  })

  it('a file opened from the error screen shows its data', async () => {
    withIdb()
    stubFetch(fakeResponse('', 404, ''))
    const result = await renderLoaded()
    expect(result.current.status).toBe('error')
    await act(async () => { await result.current.openFile(file(VALID_CSV)) })
    expect(result.current.status).toBe('ready')
  })

  it('switching back to the site forgets the file and loads the site CSV', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    await act(async () => { await result.current.openFile(file(TWO)) })
    act(() => result.current.switchToSiteData())
    await waitFor(() => expect(result.current.source).toEqual({ kind: 'site' }))
    await waitFor(() => expect(rowsOf(result.current)).toHaveLength(1))
    expect(await readLocalSource()).toBeNull()
  })

  it("switching back clears the file's skipped-row warnings while the site CSV loads", async () => {
    withIdb()
    const slow = deferredFetchResponse()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(fakeResponse(VALID_CSV)).mockReturnValueOnce(slow.promise))
    const result = await renderLoaded()
    // A duplicate TV ID → one skipped-row warning
    await act(async () => { await result.current.openFile(file(csv(VALID_ROW, VALID_ROW))) })
    expect(result.current.warnings).toHaveLength(1)
    act(() => result.current.switchToSiteData())
    await waitFor(() => expect(result.current.status).toBe('loading'))
    expect(result.current.warnings).toEqual([])
    await act(async () => { slow.release(fakeResponse(VALID_CSV)) })
    await waitFor(() => expect(result.current.status).toBe('ready'))
  })

  it('a file still being read when the user switches back to the site is not used', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    await act(async () => { await result.current.openFile(file(TWO)) })
    let release!: (text: string) => void
    const slow = { ...file(TWO), name: 'slow.csv', text: () => new Promise<string>(r => { release = r }) } as File
    let pending!: ReturnType<typeof result.current.openFile>
    act(() => { pending = result.current.openFile(slow) })
    act(() => result.current.switchToSiteData())
    let res: Awaited<typeof pending> | undefined
    await act(async () => { release(TWO); res = await pending })
    expect(res).toMatchObject({ ok: false, name: 'slow.csv', superseded: true })
    await waitFor(() => expect(rowsOf(result.current)).toHaveLength(1))
    expect(result.current.source).toEqual({ kind: 'site' })
    expect(await readLocalSource()).toBeNull()
  })

  it('a slower, older open does not replace a newer one', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    let release!: (text: string) => void
    const slow = { ...file(VALID_CSV), name: 'old.csv', text: () => new Promise<string>(r => { release = r }) } as File
    let pending!: ReturnType<typeof result.current.openFile>
    act(() => { pending = result.current.openFile(slow) })
    await act(async () => { await result.current.openFile(file(TWO, 'new.csv')) })
    let res: Awaited<typeof pending> | undefined
    await act(async () => { release(VALID_CSV); res = await pending })
    expect(res).toMatchObject({ ok: false, name: 'old.csv', superseded: true })
    expect(result.current.source).toMatchObject({ kind: 'local', name: 'new.csv' })
    expect(rowsOf(result.current)).toHaveLength(2)
    expect((await readLocalSource())?.name).toBe('new.csv')
  })

  it("switching back right after opening (before the file is saved) isn't undone on the next visit", async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    let pending!: ReturnType<typeof result.current.openFile>
    act(() => { pending = result.current.openFile(file(TWO)) })
    await waitFor(() => expect(result.current.source).toMatchObject({ kind: 'local' }), { interval: 1 })
    act(() => result.current.switchToSiteData())
    await act(async () => { await pending })
    await act(async () => { await new Promise(r => setTimeout(r, 50)) })
    expect(await readLocalSource()).toBeNull()
  })

  it('a file opened while boot is still reading the saved copy is not replaced by it', async () => {
    withIdb()
    await writeCachedCsv(CSV_URL, { text: VALID_CSV, savedAt: 1, etag: null, lastModified: null })
    const fetchFn = stubFetch(fakeResponse(VALID_CSV))
    const { result } = renderHook(() => useTvDataSource())
    // Before the IndexedDB reads resolve
    await act(async () => { await result.current.openFile(file(TWO)) })
    // Let the boot's reads finish (they're superseded and must not publish)
    await act(async () => { await new Promise(r => setTimeout(r, 50)) })
    expect(result.current.source).toMatchObject({ kind: 'local' })
    expect(rowsOf(result.current)).toHaveLength(2)
    expect(result.current.revalidateFailed).toBe(false)
    expect(fetchFn).not.toHaveBeenCalled()
  })
})

describe('followed local file (File System Access handle)', () => {
  const TWO = csv(VALID_ROW, withId('2'))
  const THREE = csv(VALID_ROW, withId('2'), withId('3'))
  // A handle whose file / permission the test controls
  function fakeHandle(text: string, lastModified = 1) {
    const state = { text, lastModified, permission: 'granted' as PermissionState, request: 'granted' as PermissionState, missing: false }
    const handle = {
      kind: 'file', name: 'mine.csv',
      getFile: async () => {
        if (state.missing) throw new DOMException('gone', 'NotFoundError')
        const text = state.text
        return { name: 'mine.csv', type: 'text/csv', size: text.length, lastModified: state.lastModified, text: () => Promise.resolve(text) } as unknown as File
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
    await act(async () => { await result.current.openFile(await h.handle.getFile(), h.handle) })
    return { result, h }
  }

  it('opening with a handle follows the file', async () => {
    const { result } = await openFollowed()
    expect(result.current.source).toMatchObject({ kind: 'local', follow: 'active' })
  })

  it('unchanged modification time → nothing re-read; changed → new data', async () => {
    const { result, h } = await openFollowed()
    let r: Awaited<ReturnType<typeof result.current.refreshLocal>> | undefined
    await act(async () => { r = await result.current.refreshLocal() })
    expect(r).toEqual({ kind: 'unchanged' })
    h.state.text = THREE
    h.state.lastModified = 2
    await act(async () => { r = await result.current.refreshLocal() })
    expect(r).toMatchObject({ kind: 'opened', result: { ok: true, shows: 3 } })
    expect(rowsOf(result.current)).toHaveLength(3)
  })

  it('no permission → needs-permission; reconnect granted → re-read; denied → unchanged', async () => {
    const { result, h } = await openFollowed()
    h.state.permission = 'prompt'
    await act(async () => { await result.current.refreshLocal() })
    expect(result.current.source).toMatchObject({ follow: 'needs-permission' })
    h.state.request = 'denied'
    let r: Awaited<ReturnType<typeof result.current.reconnect>> | undefined
    await act(async () => { r = await result.current.reconnect() })
    expect(r).toMatchObject({ kind: 'unavailable' })
    h.state.request = 'granted'
    h.state.permission = 'granted'
    h.state.text = THREE
    h.state.lastModified = 3
    await act(async () => { r = await result.current.reconnect() })
    expect(result.current.source).toMatchObject({ follow: 'active' })
    expect(rowsOf(result.current)).toHaveLength(3)
  })

  it('a moved / deleted file keeps the copy and stops following', async () => {
    const { result, h } = await openFollowed()
    h.state.missing = true
    let r: Awaited<ReturnType<typeof result.current.refreshLocal>> | undefined
    await act(async () => { r = await result.current.refreshLocal() })
    expect(r).toEqual({ kind: 'unavailable', reason: 'it was moved or deleted' })
    expect(result.current.source).toMatchObject({ follow: 'none' })
    expect(rowsOf(result.current)).toHaveLength(2)
  })

  it('a re-check that finishes after the user switched back to the site leaves the site source alone', async () => {
    const { result, h } = await openFollowed()
    let grant!: (s: PermissionState) => void
    const gate = new Promise<PermissionState>(r => { grant = r })
    ;(h.handle as unknown as { queryPermission: () => Promise<PermissionState> }).queryPermission = () => gate
    let pending: Promise<unknown> | undefined
    act(() => { pending = result.current.refreshLocal() })
    act(() => result.current.switchToSiteData())
    let r: unknown
    await act(async () => { grant('prompt'); r = await pending })
    expect(r).toEqual({ kind: 'skipped' })
    expect(result.current.source).toEqual({ kind: 'site' })
  })

  it('a changed file still being read when the user switches back is skipped, not reported as a failure', async () => {
    const { result, h } = await openFollowed()
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV))
    let release!: () => void
    const gate = new Promise<void>(r => { release = r })
    h.handle.getFile = async () => ({
      name: 'mine.csv', type: 'text/csv', size: THREE.length, lastModified: 2,
      text: async () => { await gate; return THREE },
    }) as unknown as File
    let pending: Promise<unknown> | undefined
    act(() => { pending = result.current.refreshLocal() })
    // Let refreshLocal reach the file read
    await act(async () => { await new Promise(r => setTimeout(r, 0)) })
    act(() => result.current.switchToSiteData())
    let r: unknown
    await act(async () => { release(); r = await pending })
    expect(r).toEqual({ kind: 'skipped' })
    expect(result.current.source).toEqual({ kind: 'site' })
  })

  it('a file opened without a handle is a copy (nothing to re-read)', async () => {
    withIdb()
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    await act(async () => {
      await result.current.openFile({ name: 'mine.csv', type: 'text/csv', size: TWO.length, lastModified: 1, text: () => Promise.resolve(TWO) } as unknown as File)
    })
    expect(result.current.source).toMatchObject({ follow: 'none' })
    let r: Awaited<ReturnType<typeof result.current.refreshLocal>> | undefined
    await act(async () => { r = await result.current.refreshLocal() })
    expect(r).toEqual({ kind: 'skipped' })
  })
})

describe('progress while a big local file is parsed', () => {
  // Past WORKER_MIN_CHARS (1M characters): parsed by the (fake) worker
  const bigCsv = () => {
    const rows: string[] = []
    for (let i = 1, length = 0; length < 1_000_000; i++) {
      const r = withId(String(i))
      rows.push(r)
      length += r.length + 1
    }
    return csv(...rows)
  }
  // Same protocol as src/workers/parseCsv.worker.ts: progress messages, then the result — held back
  // until the test releases it (updates inside one async act would otherwise all land in one render)
  // One releaser per worker, in creation order
  let releasers: (() => void)[] = []
  const releaseResult = () => releasers.shift()?.()
  class ProgressWorker {
    onmessage: ((e: MessageEvent) => void) | null = null
    onerror: ((e: ErrorEvent) => void) | null = null
    postMessage(text: string) {
      setTimeout(() => {
        for (const progress of [0, 30, 70]) this.onmessage?.({ data: { progress } } as MessageEvent)
      }, 0)
      releasers.push(() => this.onmessage?.({ data: { ok: true, result: parseSeriesCsv(text) } } as MessageEvent))
    }
    terminate() {}
  }

  it('openProgress names the file and the percent while parsing, then clears when the data is in', async () => {
    releasers = []
    vi.stubGlobal('Worker', ProgressWorker)
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    const text = bigCsv()
    const file = { name: 'export.csv', type: 'text/csv', size: text.length, text: () => Promise.resolve(text) } as unknown as File
    let pending!: ReturnType<typeof result.current.openFile>
    act(() => { pending = result.current.openFile(file) })
    await waitFor(() => expect(result.current.openProgress).toEqual({ name: 'export.csv', percent: 70 }))
    await act(async () => { releaseResult(); await pending })
    expect(result.current.openProgress).toBeNull()
    expect(result.current.source).toMatchObject({ kind: 'local', name: 'export.csv' })
  })

  it('a second big open owns the progress: the older one never overwrites or clears it', async () => {
    releasers = []
    vi.stubGlobal('Worker', ProgressWorker)
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    const text = bigCsv()
    const big = (name: string) => ({ name, type: 'text/csv', size: text.length, text: () => Promise.resolve(text) }) as unknown as File
    let first!: ReturnType<typeof result.current.openFile>
    let second!: ReturnType<typeof result.current.openFile>
    act(() => { first = result.current.openFile(big('a.csv')) })
    await waitFor(() => expect(result.current.openProgress?.name).toBe('a.csv'))
    act(() => { second = result.current.openFile(big('b.csv')) })
    await waitFor(() => expect(result.current.openProgress).toEqual({ name: 'b.csv', percent: 70 }))
    // The overtaken first open finishes: progress and "opening" stay with b.csv
    await act(async () => { releaseResult(); await first })
    expect(await first).toMatchObject({ ok: false, superseded: true })
    expect(result.current.opening).toBe(true)
    expect(result.current.openProgress?.name).toBe('b.csv')
    await act(async () => { releaseResult(); await second })
    expect(result.current.opening).toBe(false)
    expect(result.current.openProgress).toBeNull()
    expect(result.current.source).toMatchObject({ kind: 'local', name: 'b.csv' })
  })

  it('stopping the store mid-open clears "opening" and the progress', async () => {
    releasers = []
    vi.stubGlobal('Worker', ProgressWorker)
    stubFetch(fakeResponse(VALID_CSV))
    const store = createTvDataStore()
    store.start()
    await waitFor(() => expect(store.getSnapshot().status).toBe('ready'))
    const text = bigCsv()
    const pending = store.getSnapshot().openFile(({ name: 'x.csv', type: 'text/csv', size: text.length, text: () => Promise.resolve(text) }) as unknown as File)
    await waitFor(() => expect(store.getSnapshot().openProgress).not.toBeNull())
    store.stop()
    expect(store.getSnapshot()).toMatchObject({ opening: false, openProgress: null })
    releaseResult()
    expect(await pending).toMatchObject({ ok: false, superseded: true })
    store.start()
    expect(store.getSnapshot()).toMatchObject({ opening: false, openProgress: null })
    store.dispose()
  })

  it('a small file reports no progress', async () => {
    stubFetch(fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    const seen: unknown[] = []
    const text = csv(VALID_ROW, withId('2'))
    const file = { name: 'small.csv', type: 'text/csv', size: text.length, text: () => Promise.resolve(text) } as unknown as File
    await act(async () => { await result.current.openFile(file) })
    seen.push(result.current.openProgress)
    expect(seen).toEqual([null])
  })
})
