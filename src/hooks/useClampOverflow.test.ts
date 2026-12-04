// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useClampOverflow } from './useClampOverflow'

afterEach(() => {
  vi.unstubAllGlobals()
})

// A fake ResizeObserver the test triggers by hand
function stubResizeObserver() {
  const observers: { cb: () => void; disconnected: boolean }[] = []
  vi.stubGlobal(
    'ResizeObserver',
    class {
      entry: { cb: () => void; disconnected: boolean }
      constructor(cb: () => void) {
        this.entry = { cb, disconnected: false }
        observers.push(this.entry)
      }
      observe() {}
      disconnect() {
        this.entry.disconnected = true
      }
    }
  )
  return {
    observers,
    fire() {
      act(() => observers.filter((o) => !o.disconnected).forEach((o) => o.cb()))
    },
  }
}

// An element with controllable scroll / client heights
function element(scrollHeight: number, clientHeight = 100) {
  const el = document.createElement('p')
  const size = { scrollHeight, clientHeight }
  Object.defineProperty(el, 'scrollHeight', { get: () => size.scrollHeight })
  Object.defineProperty(el, 'clientHeight', { get: () => size.clientHeight })
  return { ref: { current: el }, size }
}

describe('useClampOverflow', () => {
  it('true when the content is taller than the clamped box, false when it fits', () => {
    const ro = stubResizeObserver()
    const e = element(180)
    const { result } = renderHook(() => useClampOverflow(e.ref))
    ro.fire()
    expect(result.current).toBe(true)
    e.size.scrollHeight = 101 // within the 1px rounding allowance
    ro.fire()
    expect(result.current).toBe(false)
  })

  it('disabled (expanded): stops observing and keeps the last answer', () => {
    const ro = stubResizeObserver()
    const e = element(180)
    const { result, rerender } = renderHook(({ enabled }) => useClampOverflow(e.ref, { enabled }), {
      initialProps: { enabled: true },
    })
    ro.fire()
    expect(result.current).toBe(true)
    rerender({ enabled: false })
    expect(ro.observers.every((o) => o.disconnected)).toBe(true)
    expect(result.current).toBe(true)
  })

  it('a new contentKey observes again; unmount disconnects', () => {
    const ro = stubResizeObserver()
    const e = element(50)
    const { rerender, unmount } = renderHook(
      ({ k }) => useClampOverflow(e.ref, { contentKey: k }),
      { initialProps: { k: 'a' } }
    )
    expect(ro.observers).toHaveLength(1)
    rerender({ k: 'b' })
    expect(ro.observers).toHaveLength(2)
    expect(ro.observers[0]!.disconnected).toBe(true)
    unmount()
    expect(ro.observers[1]!.disconnected).toBe(true)
  })

  it('without ResizeObserver → false', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    const e = element(500)
    const { result } = renderHook(() => useClampOverflow(e.ref))
    expect(result.current).toBe(false)
  })
})
