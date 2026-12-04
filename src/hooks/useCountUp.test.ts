// @vitest-environment jsdom
import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { COUNT_UP_MS, useCountUp } from './useCountUp'

// Manual rAF: each `frame(ms)` advances the clock and runs the queued callbacks
let now = 0
let queue = new Map<number, FrameRequestCallback>()
let nextId = 1
const frame = (ms: number) =>
  act(() => {
    now += ms
    const cbs = [...queue.values()]
    queue = new Map()
    cbs.forEach((cb) => cb(now))
  })

beforeEach(() => {
  now = 0
  queue = new Map()
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    const id = nextId++
    queue.set(id, cb)
    return id
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    queue.delete(id)
  })
})
afterEach(() => vi.unstubAllGlobals())

it('counts from 0 up to the target and lands exactly on it', () => {
  const { result } = renderHook(() => useCountUp(120, true))
  expect(result.current).toBe(0)
  frame(0)
  frame(COUNT_UP_MS / 2)
  expect(result.current).toBeGreaterThan(0)
  expect(result.current).toBeLessThan(120)
  frame(COUNT_UP_MS)
  expect(result.current).toBe(120)
  expect(queue.size).toBe(0)
})

it('disabled → the target at once, no frames', () => {
  const { result } = renderHook(() => useCountUp(42, false))
  expect(result.current).toBe(42)
  expect(queue.size).toBe(0)
})

it('no replay after it finished: a new target jumps there', () => {
  const { result, rerender } = renderHook(({ v }) => useCountUp(v, true), {
    initialProps: { v: 10 },
  })
  frame(0)
  frame(COUNT_UP_MS)
  expect(result.current).toBe(10)
  rerender({ v: 99 })
  expect(result.current).toBe(99)
  expect(queue.size).toBe(0)
})

it('unmount cancels the pending frame', () => {
  const { unmount } = renderHook(() => useCountUp(5, true))
  expect(queue.size).toBe(1)
  unmount()
  expect(queue.size).toBe(0)
})
