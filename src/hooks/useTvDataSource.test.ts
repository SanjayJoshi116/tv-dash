// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { useTvDataSource } from './useTvDataSource'
import { VALID_CSV, VALID_ROW, csv, withId } from '../utils/parseSeriesCsv.fixture'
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

  it('classifies a server error as http with its status', async () => {
    stubFetch(fakeResponse('boom', 500, 'Internal Server Error'))
    const result = await renderLoaded()
    expect(errorOf(result.current)).toMatchObject({ kind: 'http', status: 500 })
  })

  it('classifies a rejected request as network', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    const result = await renderLoaded()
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
    stubFetch(fakeResponse('', 500), fakeResponse(VALID_CSV))
    const result = await renderLoaded()
    expect(result.current.status).toBe('error')
    act(() => result.current.refetch())
    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(rowsOf(result.current)).toHaveLength(1))
    expect(result.current.status).toBe('ready')
  })

  it('clears previous data when a refetch fails', async () => {
    stubFetch(fakeResponse(VALID_CSV), fakeResponse('', 500))
    const result = await renderLoaded()
    expect(rowsOf(result.current)).toHaveLength(1)
    act(() => result.current.refetch())
    await waitFor(() => expect(errorOf(result.current)).toMatchObject({ kind: 'http', status: 500 }))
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
    stubFetch(fakeResponse(VALID_CSV), fakeResponse(VALID_CSV), fakeResponse('x', 500))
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
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(fakeResponse('', 500)).mockResolvedValueOnce(notModified()))
    const result = await renderLoaded()
    expect(result.current.status).toBe('error')
    await act(async () => { expect(await result.current.refresh()).toBe(false) })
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
    expect(res).toMatchObject({ ok: false, name: 'slow.csv' })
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
    expect(res).toMatchObject({ ok: false, name: 'old.csv' })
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
