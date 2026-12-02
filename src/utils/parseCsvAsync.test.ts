import { describe, it, expect, vi, afterEach } from 'vitest'
import { parseCsvAsync, WORKER_MIN_CHARS } from './parseCsvAsync'
import { parseSeriesCsv } from './parseSeriesCsv'
import { VALID_CSV, VALID_ROW, csv, withId } from './parseSeriesCsv.fixture'

afterEach(() => vi.unstubAllGlobals())

// A CSV past the worker threshold: many valid rows
const big = () => {
  const rows: string[] = []
  for (let i = 1, length = 0; length < WORKER_MIN_CHARS; i++) {
    const r = withId(String(i), VALID_ROW)
    rows.push(r)
    length += r.length + 1
  }
  return csv(...rows)
}

// An in-process stand-in for the worker: same message protocol
class FakeWorker {
  onmessage: ((e: MessageEvent) => void) | null = null
  onerror: ((e: ErrorEvent) => void) | null = null
  terminated = false
  postMessage(text: string) {
    queueMicrotask(() => {
      try {
        this.onmessage?.({ data: { ok: true, result: parseSeriesCsv(text) } } as MessageEvent)
      } catch (err) {
        this.onmessage?.({ data: { ok: false, message: (err as Error).message } } as MessageEvent)
      }
    })
  }
  terminate() { this.terminated = true }
}

describe('parseCsvAsync', () => {
  it('small text parses on the main thread with the same result', async () => {
    const factory = vi.fn()
    expect(await parseCsvAsync(VALID_CSV, factory)).toEqual(parseSeriesCsv(VALID_CSV))
    expect(factory).not.toHaveBeenCalled()
  })

  it('small text rejects with the parser error', async () => {
    await expect(parseCsvAsync('ID,Title\n1,A')).rejects.toThrow('CSV missing required columns')
  })

  it('big text goes to a worker, which is terminated after answering', async () => {
    vi.stubGlobal('Worker', FakeWorker)
    const worker = new FakeWorker()
    const text = big()
    const result = await parseCsvAsync(text, () => worker as unknown as Worker)
    expect(result.rows.length).toBe(parseSeriesCsv(text).rows.length)
    expect(worker.terminated).toBe(true)
  })

  it('a worker parse error rejects with its message', async () => {
    vi.stubGlobal('Worker', FakeWorker)
    const text = 'ID,Title\n' + 'x,'.repeat(WORKER_MIN_CHARS)
    await expect(parseCsvAsync(text, () => new FakeWorker() as unknown as Worker)).rejects.toThrow('CSV missing required columns')
  })

  it('falls back to the main thread when the worker cannot start or fails to load', async () => {
    vi.stubGlobal('Worker', FakeWorker)
    const text = big()
    const throwing = await parseCsvAsync(text, () => { throw new Error('no workers') })
    expect(throwing.rows.length).toBeGreaterThan(0)

    const broken = new FakeWorker()
    broken.postMessage = () => queueMicrotask(() => broken.onerror?.({ preventDefault() {} } as ErrorEvent))
    const viaError = await parseCsvAsync(text, () => broken as unknown as Worker)
    expect(viaError.rows.length).toBe(throwing.rows.length)
  })

  it('without Worker support it parses on the main thread', async () => {
    vi.stubGlobal('Worker', undefined)
    const factory = vi.fn()
    expect((await parseCsvAsync(big(), factory)).rows.length).toBeGreaterThan(0)
    expect(factory).not.toHaveBeenCalled()
  })
})
