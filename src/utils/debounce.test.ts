import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createDebouncer } from './debounce'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('createDebouncer', () => {
  it('runs a key once after the delay; a new schedule restarts the wait', () => {
    const run = vi.fn()
    const d = createDebouncer<string>(run, 300)
    d.schedule('a')
    vi.advanceTimersByTime(200)
    d.schedule('a')
    vi.advanceTimersByTime(200)
    expect(run).not.toHaveBeenCalled()
    vi.advanceTimersByTime(100)
    expect(run).toHaveBeenCalledExactlyOnceWith('a')
    expect(d.isPending('a')).toBe(false)
  })

  it('keys are independent', () => {
    const run = vi.fn()
    const d = createDebouncer<number>(run, 100)
    d.schedule(1)
    vi.advanceTimersByTime(50)
    d.schedule(2)
    vi.advanceTimersByTime(50)
    expect(run.mock.calls).toEqual([[1]])
    vi.advanceTimersByTime(50)
    expect(run.mock.calls).toEqual([[1], [2]])
  })

  it('flush runs a pending key now (once), and does nothing for a key that is not pending', () => {
    const run = vi.fn()
    const d = createDebouncer<string>(run, 100)
    d.flush('a')
    expect(run).not.toHaveBeenCalled()
    d.schedule('a')
    d.flush('a')
    expect(run).toHaveBeenCalledExactlyOnceWith('a')
    vi.advanceTimersByTime(200)
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('flushAll runs every pending key once and leaves nothing pending', () => {
    const run = vi.fn()
    const d = createDebouncer<string>(run, 100)
    d.schedule('a')
    d.schedule('b')
    expect(d.pendingKeys()).toEqual(['a', 'b'])
    d.flushAll()
    expect(run.mock.calls).toEqual([['a'], ['b']])
    expect(d.pendingKeys()).toEqual([])
    d.flushAll()
    vi.advanceTimersByTime(200)
    expect(run).toHaveBeenCalledTimes(2)
  })

  it('a key is no longer pending while it runs', () => {
    const d = createDebouncer<string>((key) => {
      seen.push(d.isPending(key))
    }, 100)
    const seen: boolean[] = []
    d.schedule('a')
    vi.advanceTimersByTime(100)
    d.schedule('b')
    d.flush('b')
    expect(seen).toEqual([false, false])
  })

  it('cancel / cancelAll drop pending runs without running them', () => {
    const run = vi.fn()
    const d = createDebouncer<string>(run, 100)
    d.schedule('a')
    d.schedule('b')
    d.cancel('a')
    expect(d.isPending('a')).toBe(false)
    expect(d.isPending('b')).toBe(true)
    d.cancelAll()
    vi.advanceTimersByTime(200)
    expect(run).not.toHaveBeenCalled()
  })

  it('uses injected timers', () => {
    const set = vi.fn(() => 7 as unknown as ReturnType<typeof setTimeout>)
    const clear = vi.fn()
    const d = createDebouncer<string>(() => {}, 100, { set, clear })
    d.schedule('a')
    d.schedule('a')
    expect(set).toHaveBeenCalledTimes(2)
    expect(clear).toHaveBeenCalledExactlyOnceWith(7)
  })
})
