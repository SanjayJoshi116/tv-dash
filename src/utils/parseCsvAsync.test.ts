import { describe, it, expect, vi, afterEach } from 'vitest'
import { parseCsvAsync, WORKER_MIN_CHARS } from './parseCsvAsync'
import { parseSeriesCsv } from './parseSeriesCsv'
import { VALID_CSV } from './parseSeriesCsv.fixture'
import { bigCsv as big, fakeParseWorker } from './parseWorker.fixture'

afterEach(() => vi.unstubAllGlobals())

// The fake worker, also stubbed as the global Worker (progress like the real one: 0, some steps, result)
const fake = () => {
  const w = fakeParseWorker({ progress: [0, 40, 100] })
  vi.stubGlobal('Worker', w.Worker)
  return w
}
const workerOf = (w: ReturnType<typeof fake>) => () => new w.Worker() as unknown as Worker

describe('parseCsvAsync', () => {
  it('small text parses on the main thread with the same result', async () => {
    const factory = vi.fn()
    expect(await parseCsvAsync(VALID_CSV, { createWorker: factory })).toEqual(parseSeriesCsv(VALID_CSV))
    expect(factory).not.toHaveBeenCalled()
  })

  it('the worker path matches headers as loosely as the main thread', async () => {
    const text = big().replace(/^[^\n]*/, head => head.split(',').map(h => ` ${h.toLowerCase()} `).join(','))
    const result = await parseCsvAsync(text, { createWorker: workerOf(fakeParseWorker()) })
    expect(result.rows[0].tvId).toBe(1)
    expect(result.warnings).toEqual([])
  })

  it('small text rejects with the parser error', async () => {
    await expect(parseCsvAsync('ID,Title\n1,A')).rejects.toThrow('CSV missing required columns')
  })

  it('big text goes to a worker, which is terminated after answering', async () => {
    const w = fake()
    const worker = new w.Worker()
    const text = big()
    const result = await parseCsvAsync(text, { createWorker: () => worker as unknown as Worker })
    expect(result.rows.length).toBe(parseSeriesCsv(text).rows.length)
    expect(worker.terminated).toBe(true)
  })

  it('a worker parse error rejects with its message', async () => {
    const w = fake()
    const text = 'ID,Title\n' + 'x,'.repeat(WORKER_MIN_CHARS)
    await expect(parseCsvAsync(text, { createWorker: workerOf(w) })).rejects.toThrow('CSV missing required columns')
  })

  it('falls back to the main thread when the worker cannot start or fails to load', async () => {
    const w = fake()
    const text = big()
    const throwing = await parseCsvAsync(text, { createWorker: () => { throw new Error('no workers') } })
    expect(throwing.rows.length).toBeGreaterThan(0)

    const broken = new w.Worker()
    broken.postMessage = () => queueMicrotask(() => broken.onerror?.({ preventDefault() {} } as ErrorEvent))
    const viaError = await parseCsvAsync(text, { createWorker: () => broken as unknown as Worker })
    expect(viaError.rows.length).toBe(throwing.rows.length)
  })

  it('without Worker support it parses on the main thread', async () => {
    vi.stubGlobal('Worker', undefined)
    const factory = vi.fn()
    expect((await parseCsvAsync(big(), { createWorker: factory })).rows.length).toBeGreaterThan(0)
    expect(factory).not.toHaveBeenCalled()
  })

  it('reports which path parsed (for the load timing)', async () => {
    const small = vi.fn()
    await parseCsvAsync(VALID_CSV, { onStrategy: small })
    expect(small).toHaveBeenCalledExactlyOnceWith(false)

    const w = fake()
    const viaWorker = vi.fn()
    await parseCsvAsync(big(), { createWorker: workerOf(w), onStrategy: viaWorker })
    expect(viaWorker).toHaveBeenCalledExactlyOnceWith(true)

    const fallback = vi.fn()
    await parseCsvAsync(big(), { createWorker: () => { throw new Error('no workers') }, onStrategy: fallback })
    expect(fallback).toHaveBeenCalledExactlyOnceWith(false)
  })

  it("forwards the worker's progress; the main-thread path reports none", async () => {
    const w = fake()
    const seen: number[] = []
    await parseCsvAsync(big(), { createWorker: workerOf(w), onProgress: p => seen.push(p) })
    expect(seen).toEqual([0, 40, 100])
    const none = vi.fn()
    await parseCsvAsync(VALID_CSV, { onProgress: none })
    expect(none).not.toHaveBeenCalled()
  })

  it('a big Blob is posted to the worker as is (read there, never as a string here)', async () => {
    const w = fake()
    const text = big()
    const blob = new Blob([text])
    const result = await parseCsvAsync(blob, { createWorker: workerOf(w) })
    expect(w.created[0].received).toBe(blob)
    expect(result.rows.length).toBe(parseSeriesCsv(text).rows.length)
  })

  it('a small Blob is read and parsed on the main thread', async () => {
    const factory = vi.fn()
    expect(await parseCsvAsync(new Blob([VALID_CSV]), { createWorker: factory })).toEqual(parseSeriesCsv(VALID_CSV))
    expect(factory).not.toHaveBeenCalled()
  })

  it('a worker that fails to load still parses the Blob here (it was not transferred away)', async () => {
    const w = fake()
    const text = big()
    const broken = new w.Worker()
    broken.postMessage = () => queueMicrotask(() => broken.onerror?.({ preventDefault() {} } as ErrorEvent))
    const result = await parseCsvAsync(new Blob([text]), { createWorker: () => broken as unknown as Worker })
    expect(result.rows.length).toBe(parseSeriesCsv(text).rows.length)
  })

  it('a string is still posted as a string', async () => {
    const w = fake()
    const text = big()
    await parseCsvAsync(text, { createWorker: workerOf(w) })
    expect(w.created[0].received).toBe(text)
  })
})
