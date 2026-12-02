import { describe, it, expect, vi, afterEach } from 'vitest'
import { createCsvResource, type CsvLoaded, type CsvResourceOptions } from './csvResource'
import type { TvDataError } from './dataError'

// The fetch lifecycle on its own, with a trivial parser (lines → array). useTvDataSource.test.ts is
// the regression net for the TV data built on it.

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

type Res = { ok: boolean; status: number; statusText: string; headers?: Headers; text: () => Promise<string> }
const ok = (body: string, headers: Record<string, string> = {}): Res => ({ ok: true, status: 200, statusText: 'OK', headers: new Headers(headers), text: () => Promise.resolve(body) })
const status = (code: number): Res => ({ ok: false, status: code, statusText: '', text: () => Promise.resolve('') })
const deferred = () => {
  let release!: (r: Res) => void
  const promise = new Promise<Res>(r => { release = r })
  return { promise, release }
}
const flush = () => new Promise(r => setTimeout(r, 0))

function setup(overrides: Partial<CsvResourceOptions<string[]>> = {}) {
  const loaded: CsvLoaded<string[]>[] = []
  const failed: TvDataError[] = []
  const refreshFailed = vi.fn()
  const refreshing: boolean[] = []
  const parse = vi.fn(async (text: string) => {
    if (text === 'broken') throw new Error('CSV missing required columns: TV ID')
    return text.split('\n')
  })
  const resource = createCsvResource<string[]>({
    url: '/data.csv',
    parse,
    retryDelays: [10, 30],
    onLoaded: l => { loaded.push(l) },
    onFailed: e => { failed.push(e) },
    onRefreshFailed: refreshFailed,
    onRefreshingChange: r => { refreshing.push(r) },
    ...overrides,
  })
  return { resource, loaded, failed, refreshFailed, refreshing, parse }
}

describe('createCsvResource', () => {
  it('load → parsed text with validators and timing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok('a\nb', { ETag: '"v1"' })))
    const t = setup()
    t.resource.load()
    await vi.waitFor(() => expect(t.loaded).toHaveLength(1))
    expect(t.loaded[0]).toMatchObject({ via: 'load', text: 'a\nb', parsed: ['a', 'b'], validators: { etag: '"v1"', lastModified: null } })
    expect(t.loaded[0].parseMs).not.toBeNull()
  })

  it('a newer load makes the older answer stale', async () => {
    const slow = deferred()
    vi.stubGlobal('fetch', vi.fn().mockReturnValueOnce(slow.promise).mockResolvedValueOnce(ok('new')))
    const t = setup()
    t.resource.load()
    t.resource.load()
    await vi.waitFor(() => expect(t.loaded).toHaveLength(1))
    slow.release(ok('old'))
    await flush()
    expect(t.loaded.map(l => l.text)).toEqual(['new'])
  })

  it('a load supersedes a running refresh', async () => {
    const slow = deferred()
    vi.stubGlobal('fetch', vi.fn().mockReturnValueOnce(slow.promise).mockResolvedValueOnce(ok('loaded')))
    const t = setup()
    const r = t.resource.refresh()
    t.resource.load()
    slow.release(ok('refreshed'))
    expect(await r).toBe(false)
    await vi.waitFor(() => expect(t.loaded).toHaveLength(1))
    expect(t.loaded[0].text).toBe('loaded')
    expect(t.refreshFailed).not.toHaveBeenCalled()
  })

  it('concurrent refreshes share one request', async () => {
    const fn = vi.fn().mockResolvedValue(ok('a'))
    vi.stubGlobal('fetch', fn)
    const t = setup()
    const a = t.resource.refresh()
    const b = t.resource.refresh()
    expect(b).toBe(a)
    expect(await a).toBe(true)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(t.refreshing).toEqual([true, false])
  })

  it('a refresh sends the current validators; a 304 confirms the current text without parsing', async () => {
    const fn = vi.fn()
      .mockResolvedValueOnce(ok('a', { ETag: '"v1"' }))
      .mockResolvedValueOnce(status(304))
    vi.stubGlobal('fetch', fn)
    const t = setup()
    t.resource.load()
    await vi.waitFor(() => expect(t.loaded).toHaveLength(1))
    expect(await t.resource.refresh()).toBe(true)
    expect((fn.mock.calls[1][1] as RequestInit).headers).toEqual({ 'If-None-Match': '"v1"' })
    expect(t.loaded[1]).toMatchObject({ via: 'refresh', text: 'a', parsed: null, parseMs: null })
    expect(t.parse).toHaveBeenCalledTimes(1)
  })

  it('the same text again is not parsed (parsed: null)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok('same')))
    const t = setup()
    t.resource.load()
    await vi.waitFor(() => expect(t.loaded).toHaveLength(1))
    await t.resource.refresh()
    expect(t.loaded[1].parsed).toBeNull()
    expect(t.parse).toHaveBeenCalledTimes(1)
  })

  it('a broken text is never recorded as current: it fails every time', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(ok('a')).mockResolvedValue(ok('broken')))
    const t = setup()
    t.resource.load()
    await vi.waitFor(() => expect(t.loaded).toHaveLength(1))
    expect(await t.resource.refresh()).toBe(false)
    expect(await t.resource.refresh()).toBe(false)
    expect(t.parse).toHaveBeenCalledTimes(3)
    expect(t.refreshFailed).toHaveBeenCalledTimes(2)
  })

  it('a failed load is classified and forgets the current text', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(ok('a')).mockResolvedValueOnce(ok('broken')).mockResolvedValueOnce(status(304)))
    const t = setup()
    t.resource.load()
    await vi.waitFor(() => expect(t.loaded).toHaveLength(1))
    t.resource.load()
    await vi.waitFor(() => expect(t.failed).toHaveLength(1))
    expect(t.failed[0]).toMatchObject({ kind: 'parse', message: 'CSV missing required columns: TV ID' })
    // Nothing current any more: a 304 can't confirm anything
    expect(await t.resource.refresh()).toBe(false)
  })

  it('network errors / 5xx are retried with the delays, then reported', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const fn = vi.fn().mockResolvedValue(status(502))
    vi.stubGlobal('fetch', fn)
    const t = setup()
    t.resource.load()
    await vi.advanceTimersByTimeAsync(50)
    await vi.waitFor(() => expect(t.failed).toHaveLength(1))
    expect(fn).toHaveBeenCalledTimes(3)
    expect(t.failed[0]).toMatchObject({ kind: 'http', status: 502 })
  })

  it('a network error then a success loads without a failure', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce(ok('a')))
    const t = setup()
    t.resource.load()
    await vi.advanceTimersByTimeAsync(20)
    await vi.waitFor(() => expect(t.loaded).toHaveLength(1))
    expect(t.failed).toEqual([])
  })

  it('times out', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.stubGlobal('fetch', vi.fn((_u: string, { signal }: { signal: AbortSignal }) =>
      new Promise((_, reject) => signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError'))))))
    const t = setup({ timeoutMs: 1000 })
    t.resource.load()
    await vi.advanceTimersByTimeAsync(1000)
    await vi.waitFor(() => expect(t.failed).toHaveLength(1))
    expect(t.failed[0]).toEqual({ kind: 'timeout', message: 'No response within 1s' })
  })


  it('seed: a saved text becomes current, so a refresh revalidates it', async () => {
    const fn = vi.fn().mockResolvedValue(status(304))
    vi.stubGlobal('fetch', fn)
    const t = setup()
    t.resource.seed('saved', { etag: '"s"', lastModified: null })
    expect(await t.resource.refresh()).toBe(true)
    expect((fn.mock.calls[0][1] as RequestInit).headers).toEqual({ 'If-None-Match': '"s"' })
    expect(t.loaded[0]).toMatchObject({ text: 'saved', parsed: null })
  })

  it('after dispose: running answers are stale, load / refresh do nothing', async () => {
    const slow = deferred()
    const fn = vi.fn().mockReturnValueOnce(slow.promise)
    vi.stubGlobal('fetch', fn)
    const t = setup()
    t.resource.load()
    t.resource.dispose()
    slow.release(ok('late'))
    await flush()
    t.resource.load()
    expect(await t.resource.refresh()).toBe(false)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(t.loaded).toEqual([])
  })
})
