import { describe, it, expect } from 'vitest'
import { HttpError, webPageError } from './dataError'
import { RETRY_DELAYS_MS, anySignal, isTransient, timeoutSignal } from './retry'

describe('isTransient', () => {
  it('network errors and 5xx are worth another attempt', () => {
    expect(isTransient(new TypeError('Failed to fetch'), false)).toBe(true)
    expect(isTransient(new HttpError(500, ''), false)).toBe(true)
    expect(isTransient(new HttpError(503, 'Service Unavailable'), false)).toBe(true)
  })

  it('not found, other 4xx, a web page, parse errors and timeouts are not', () => {
    expect(isTransient(new HttpError(404, ''), false)).toBe(false)
    expect(isTransient(new HttpError(403, ''), false)).toBe(false)
    expect(isTransient(webPageError(), false)).toBe(false)
    expect(isTransient(new Error('CSV missing required columns: TV ID'), false)).toBe(false)
    expect(isTransient(new DOMException('Aborted', 'AbortError'), true)).toBe(false)
    expect(isTransient(new TypeError('Failed to fetch'), true)).toBe(false)
  })

  it('waits about 1s, then about 3s', () => {
    expect(RETRY_DELAYS_MS).toEqual([1000, 3000])
  })
})

const aborted = (signal: AbortSignal) =>
  new Promise<void>((r) => signal.addEventListener('abort', () => r(), { once: true }))
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe('timeoutSignal', () => {
  it('aborts after the timeout and says it timed out', async () => {
    const parent = new AbortController()
    const t = timeoutSignal(parent.signal, 20)
    await aborted(t.signal)
    expect(t.timedOut()).toBe(true)
    expect(parent.signal.aborted).toBe(false)
  })

  it("follows the parent's abort, which is not a timeout", async () => {
    const parent = new AbortController()
    const t = timeoutSignal(parent.signal, 1_000)
    parent.abort()
    expect(t.signal.aborted).toBe(true)
    expect(t.timedOut()).toBe(false)
    t.clear()
  })

  it('an already aborted parent gives an aborted signal', () => {
    const parent = new AbortController()
    parent.abort()
    const t = timeoutSignal(parent.signal, 1_000)
    expect(t.signal.aborted).toBe(true)
    expect(t.timedOut()).toBe(false)
    t.clear()
  })

  it('after clear() a late timeout no longer counts', async () => {
    const parent = new AbortController()
    const t = timeoutSignal(parent.signal, 20)
    t.clear()
    await sleep(40)
    expect(t.timedOut()).toBe(false)
  })
})

it('clear() really stops the timer', async () => {
  const t = timeoutSignal(new AbortController().signal, 20)
  t.clear()
  await sleep(40)
  expect(t.signal.aborted).toBe(false)
})

describe('anySignal', () => {
  it('aborts when either side aborts, with that reason', () => {
    const a = new AbortController()
    const b = new AbortController()
    const linked = anySignal(a.signal, b.signal)
    expect(linked.signal.aborted).toBe(false)
    b.abort('b went')
    expect(linked.signal.aborted).toBe(true)
    expect(linked.signal.reason).toBe('b went')

    const c = new AbortController()
    const first = anySignal(c.signal, new AbortController().signal)
    c.abort('c went')
    expect(first.signal.reason).toBe('c went')
  })

  it('an already aborted side gives an aborted signal', () => {
    const a = new AbortController()
    a.abort('early')
    const linked = anySignal(a.signal, new AbortController().signal)
    expect(linked.signal.aborted).toBe(true)
    expect(linked.signal.reason).toBe('early')
  })

  it('dispose() detaches: a later abort of a side no longer reaches it', () => {
    const a = new AbortController()
    const b = new AbortController()
    const linked = anySignal(a.signal, b.signal)
    linked.dispose()
    a.abort()
    b.abort()
    expect(linked.signal.aborted).toBe(false)
  })

  it('after one side aborts, it no longer listens to the other', () => {
    const a = new AbortController()
    const b = new AbortController()
    let removed = 0
    const remove = b.signal.removeEventListener.bind(b.signal)
    b.signal.removeEventListener = ((...args: Parameters<typeof remove>) => {
      removed++
      remove(...args)
    }) as typeof remove
    anySignal(a.signal, b.signal)
    a.abort()
    expect(removed).toBe(1)
  })
})
