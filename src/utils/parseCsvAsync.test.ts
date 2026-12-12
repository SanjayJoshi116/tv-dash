import { describe, it, expect, vi, afterEach } from 'vitest'
import { isAbortError, parseCsvAsync, WORKER_MIN_CHARS, workerThreshold } from './parseCsvAsync'
import { parseSeriesCsv } from './parseSeriesCsv'
import { VALID_CSV } from './parseSeriesCsv.fixture'
import { bigCsv as big, fakeParseWorker, rowsCsv } from './parseWorker.fixture'
import { PARTIAL_ROWS } from './parseSeriesCsv'

afterEach(() => vi.unstubAllGlobals())

// The fake worker, also stubbed as the global Worker (progress like the real one: 0, some steps, no
// guaranteed 100, then the result — parseCsv.worker.test.ts)
const fake = () => {
  const w = fakeParseWorker({ progress: [0, 40] })
  vi.stubGlobal('Worker', w.Worker)
  return w
}
const workerOf = (w: ReturnType<typeof fake>) => () => new w.Worker() as unknown as Worker

describe('parseCsvAsync', () => {
  it('small text parses on the main thread with the same result', async () => {
    const factory = vi.fn()
    expect(await parseCsvAsync(VALID_CSV, { createWorker: factory })).toEqual(
      parseSeriesCsv(VALID_CSV)
    )
    expect(factory).not.toHaveBeenCalled()
  })

  it('the worker path matches headers as loosely as the main thread', async () => {
    const text = big().replace(/^[^\n]*/, (head) =>
      head
        .split(',')
        .map((h) => ` ${h.toLowerCase()} `)
        .join(',')
    )
    const result = await parseCsvAsync(text, { createWorker: workerOf(fakeParseWorker()) })
    expect(result.rows[0]!.tvId).toBe(1)
    expect(result.warnings).toEqual([])
  })

  // v0.4.125: the header pre-scan runs wherever parseSeriesCsv does
  const castFirst = (text: string) => {
    const nl = text.indexOf('\n')
    return 'Cast,' + text.slice(0, nl) + text.slice(nl).replace(/\n/g, '\nSomebody Else,')
  }

  it('the worker path: the standard header beats an alias before it', async () => {
    const result = await parseCsvAsync(castFirst(big()), {
      createWorker: workerOf(fakeParseWorker()),
    })
    expect(result.rows[0]!.actors).toEqual(['Bryan Cranston'])
  })

  it('a Blob, small or big: the standard header beats an alias before it', async () => {
    const small = await parseCsvAsync(new Blob([castFirst(VALID_CSV)]), { createWorker: vi.fn() })
    expect(small.rows[0]!.actors).toEqual(['Bryan Cranston'])
    const bigResult = await parseCsvAsync(new Blob([castFirst(big())]), {
      createWorker: workerOf(fakeParseWorker()),
    })
    expect(bigResult.rows[0]!.actors).toEqual(['Bryan Cranston'])
  })

  // v0.4.247: the leading-empty-line strip runs wherever parseSeriesCsv does
  it('a Blob, small or big: a CRLF empty line before LF rows loads as without it', async () => {
    const small = await parseCsvAsync(new Blob(['\r\n' + VALID_CSV]), { createWorker: vi.fn() })
    expect(small).toEqual(parseSeriesCsv(VALID_CSV))
    const text = big()
    const bigResult = await parseCsvAsync(new Blob(['\r\n' + text]), {
      createWorker: workerOf(fakeParseWorker()),
    })
    expect(bigResult).toEqual(parseSeriesCsv(text))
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
    await expect(parseCsvAsync(text, { createWorker: workerOf(w) })).rejects.toThrow(
      'CSV missing required columns'
    )
  })

  it('falls back to the main thread when the worker cannot start or fails to load', async () => {
    const w = fake()
    const text = big()
    const throwing = await parseCsvAsync(text, {
      createWorker: () => {
        throw new Error('no workers')
      },
    })
    expect(throwing.rows.length).toBeGreaterThan(0)

    const broken = new w.Worker()
    broken.postMessage = () =>
      queueMicrotask(() => broken.onerror?.({ preventDefault() {} } as ErrorEvent))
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
    await parseCsvAsync(big(), {
      createWorker: () => {
        throw new Error('no workers')
      },
      onStrategy: fallback,
    })
    expect(fallback).toHaveBeenCalledExactlyOnceWith(false)
  })

  it("forwards the worker's progress; the main-thread path reports none", async () => {
    const w = fake()
    const seen: number[] = []
    await parseCsvAsync(big(), { createWorker: workerOf(w), onProgress: (p) => seen.push(p) })
    expect(seen).toEqual([0, 40])
    const none = vi.fn()
    await parseCsvAsync(VALID_CSV, { onProgress: none })
    expect(none).not.toHaveBeenCalled()
  })

  it('a big Blob is posted to the worker as is (read there, never as a string here)', async () => {
    const w = fake()
    const text = big()
    const blob = new Blob([text])
    const result = await parseCsvAsync(blob, { createWorker: workerOf(w) })
    expect(w.created[0]!.received).toBe(blob)
    expect(result.rows.length).toBe(parseSeriesCsv(text).rows.length)
  })

  it('a small Blob is read and parsed on the main thread', async () => {
    const factory = vi.fn()
    expect(await parseCsvAsync(new Blob([VALID_CSV]), { createWorker: factory })).toEqual(
      parseSeriesCsv(VALID_CSV)
    )
    expect(factory).not.toHaveBeenCalled()
  })

  it('a worker that fails to load still parses the Blob here (it was not transferred away)', async () => {
    const w = fake()
    const text = big()
    const broken = new w.Worker()
    broken.postMessage = () =>
      queueMicrotask(() => broken.onerror?.({ preventDefault() {} } as ErrorEvent))
    const result = await parseCsvAsync(new Blob([text]), {
      createWorker: () => broken as unknown as Worker,
    })
    expect(result.rows.length).toBe(parseSeriesCsv(text).rows.length)
  })

  it('a string is still posted as a string', async () => {
    const w = fake()
    const text = big()
    await parseCsvAsync(text, { createWorker: workerOf(w) })
    expect(w.created[0]!.received).toBe(text)
  })
})

// v0.4.130: the size threshold per device
describe('workerThreshold', () => {
  it('WORKER_MIN_CHARS by default; a quarter on ≤ 4 cores or ≤ 4 GB', () => {
    expect(workerThreshold({ cores: 8, memoryGb: 8 })).toBe(WORKER_MIN_CHARS)
    expect(workerThreshold({ cores: 4, memoryGb: 8 })).toBe(WORKER_MIN_CHARS / 4)
    expect(workerThreshold({ cores: 8, memoryGb: 4 })).toBe(WORKER_MIN_CHARS / 4)
    expect(workerThreshold({ cores: 2, memoryGb: 2 })).toBe(WORKER_MIN_CHARS / 4)
  })

  it('an absent value does not count; both absent → the default', () => {
    expect(workerThreshold({ cores: 8 })).toBe(WORKER_MIN_CHARS)
    expect(workerThreshold({ cores: 4 })).toBe(WORKER_MIN_CHARS / 4)
    expect(workerThreshold({ memoryGb: 2 })).toBe(WORKER_MIN_CHARS / 4)
    expect(workerThreshold({})).toBe(WORKER_MIN_CHARS)
    expect(workerThreshold()).toBe(WORKER_MIN_CHARS)
  })
})

describe('parseCsvAsync threshold', () => {
  // true = the worker parsed it
  const viaWorker = async (input: string | Blob, threshold: number) => {
    const w = fake()
    await parseCsvAsync(input, { createWorker: workerOf(w), threshold })
    return w.created.length > 0
  }

  it('a string: its length just below the threshold → main thread; at it → the worker', async () => {
    expect(await viaWorker(VALID_CSV, VALID_CSV.length + 1)).toBe(false)
    expect(await viaWorker(VALID_CSV, VALID_CSV.length)).toBe(true)
  })

  it('a Blob: its byte size just below the threshold → main thread; at it → the worker', async () => {
    const blob = new Blob([VALID_CSV])
    expect(await viaWorker(blob, blob.size + 1)).toBe(false)
    expect(await viaWorker(blob, blob.size)).toBe(true)
  })

  it('non-Latin text: a Blob counts bytes (more than characters), so it reaches the worker first', async () => {
    const text = VALID_CSV.replace('Breaking Bad', 'Во все тяжкие')
    const blob = new Blob([text])
    expect(blob.size).toBeGreaterThan(text.length)
    expect(await viaWorker(text, blob.size)).toBe(false)
    expect(await viaWorker(blob, blob.size)).toBe(true)
  })
})

describe('parseCsvAsync: a superseded parse (signal)', () => {
  const rejection = (p: Promise<unknown>) =>
    p.then(
      () => null,
      (e: unknown) => e
    )

  it('already aborted → rejects at once, no worker', async () => {
    const factory = vi.fn()
    const err = await rejection(
      parseCsvAsync(big(), { createWorker: factory, signal: AbortSignal.abort() })
    )
    expect(isAbortError(err)).toBe(true)
    expect(factory).not.toHaveBeenCalled()
  })

  it('aborted while the worker parses → terminated, rejects, no later progress or result', async () => {
    const w = fakeParseWorker({ progress: [0, 40], hold: true })
    vi.stubGlobal('Worker', w.Worker)
    const controller = new AbortController()
    const onProgress = vi.fn()
    const pending = rejection(
      parseCsvAsync(big(), {
        createWorker: () => new w.Worker() as unknown as Worker,
        signal: controller.signal,
        onProgress,
      })
    )
    controller.abort()
    const err = await pending
    expect(isAbortError(err)).toBe(true)
    expect(w.created[0]?.terminated).toBe(true)
    // The held answer arriving late changes nothing
    w.release()
    await new Promise((r) => setTimeout(r, 10))
    expect(onProgress).not.toHaveBeenCalled()
  })

  it('aborted after the answer → the result stands', async () => {
    const controller = new AbortController()
    const w = fakeParseWorker()
    vi.stubGlobal('Worker', w.Worker)
    const result = await parseCsvAsync(big(), {
      createWorker: () => new w.Worker() as unknown as Worker,
      signal: controller.signal,
    })
    controller.abort()
    expect(result.rows.length).toBeGreaterThan(0)
  })

  it('main thread: an abort during the read rejects instead of returning rows', async () => {
    const controller = new AbortController()
    const blob = new Blob([VALID_CSV])
    const pending = rejection(parseCsvAsync(blob, { signal: controller.signal }))
    controller.abort()
    expect(isAbortError(await pending)).toBe(true)
  })
})

describe('parseCsvAsync: partial rows (v0.4.208)', () => {
  it('asked for: the worker gets { input, partial }, the first rows arrive once, then the result', async () => {
    const w = fakeParseWorker({ progress: [] })
    // (The path check needs a Worker global)
    vi.stubGlobal('Worker', w.Worker)
    const worker = new w.Worker()
    const text = rowsCsv(PARTIAL_ROWS * 2 + 3)
    const seen: number[] = []
    const result = await parseCsvAsync(text, {
      createWorker: () => worker as unknown as Worker,
      onPartial: (rows) => seen.push(rows.length),
    })
    expect(worker.received).toEqual({ input: text, partial: true })
    expect(seen).toEqual([PARTIAL_ROWS])
    expect(result.rows).toHaveLength(PARTIAL_ROWS * 2 + 3)
  })

  it('not asked for: the input is posted alone; the main thread never reports partial rows', async () => {
    const w = fakeParseWorker({ progress: [] })
    // (The path check needs a Worker global)
    vi.stubGlobal('Worker', w.Worker)
    const worker = new w.Worker()
    const text = big()
    await parseCsvAsync(text, { createWorker: () => worker as unknown as Worker })
    expect(worker.received).toBe(text)
    const onPartial = vi.fn()
    await parseCsvAsync(rowsCsv(PARTIAL_ROWS + 1), { threshold: Infinity, onPartial })
    expect(onPartial).not.toHaveBeenCalled()
  })
})
