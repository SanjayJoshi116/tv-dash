// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useDebouncedSave, useKeyedDebouncedSave } from './useDebouncedSave'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

const pageHide = () => window.dispatchEvent(new Event('pagehide'))

describe('useDebouncedSave', () => {
  it('saves the latest value once, after the delay', () => {
    const save = vi.fn()
    const { result } = renderHook(() => useDebouncedSave<string>(save, 300))
    act(() => {
      result.current.schedule('a')
    })
    act(() => {
      vi.advanceTimersByTime(100)
    })
    act(() => {
      result.current.schedule('b')
    })
    expect(result.current.isPending()).toBe(true)
    act(() => {
      vi.advanceTimersByTime(299)
    })
    expect(save).not.toHaveBeenCalled()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(save).toHaveBeenCalledExactlyOnceWith('b')
    expect(result.current.isPending()).toBe(false)
  })

  it('a pending value is saved on unmount (not dropped)', () => {
    const save = vi.fn()
    const { result, unmount } = renderHook(() => useDebouncedSave<string>(save, 300))
    act(() => {
      result.current.schedule('last')
    })
    unmount()
    expect(save).toHaveBeenCalledExactlyOnceWith('last')
    vi.advanceTimersByTime(1000)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('a pending value is saved on pagehide (closing / reloading the tab)', () => {
    const save = vi.fn()
    const { result } = renderHook(() => useDebouncedSave<string>(save, 300))
    act(() => {
      result.current.schedule('closing')
    })
    pageHide()
    expect(save).toHaveBeenCalledExactlyOnceWith('closing')
    expect(result.current.isPending()).toBe(false)
  })

  it('nothing pending → unmount and pagehide save nothing', () => {
    const save = vi.fn()
    const { unmount } = renderHook(() => useDebouncedSave<string>(save, 300))
    pageHide()
    unmount()
    expect(save).not.toHaveBeenCalled()
  })

  it('cancel drops the pending value', () => {
    const save = vi.fn()
    const { result, unmount } = renderHook(() => useDebouncedSave<string>(save, 300))
    act(() => {
      result.current.schedule('x')
    })
    act(() => {
      result.current.cancel()
    })
    unmount()
    expect(save).not.toHaveBeenCalled()
  })

  it('uses the latest save callback; the returned object is stable', () => {
    const first = vi.fn()
    const second = vi.fn()
    const { result, rerender } = renderHook(({ save }) => useDebouncedSave<string>(save, 300), {
      initialProps: { save: first },
    })
    const api = result.current
    act(() => {
      api.schedule('v')
    })
    rerender({ save: second })
    expect(result.current).toBe(api)
    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledExactlyOnceWith('v')
  })
})

describe('useKeyedDebouncedSave', () => {
  it('one pending save per key; pagehide hands the pending keys to onPageHide first, then saves them', () => {
    const order: string[] = []
    const save = vi.fn((k: number) => {
      order.push(`save ${k}`)
    })
    const onPageHide = vi.fn((keys: number[]) => {
      order.push(`pagehide ${keys.join(',')}`)
    })
    const { result } = renderHook(() => useKeyedDebouncedSave<number>(save, 500, { onPageHide }))
    act(() => {
      result.current.schedule(1)
      result.current.schedule(2)
      result.current.schedule(1)
    })
    expect(result.current.isPending(1)).toBe(true)
    pageHide()
    // Re-scheduling 1 moved it behind 2
    expect(order).toEqual(['pagehide 2,1', 'save 2', 'save 1'])
    expect(result.current.pendingKeys()).toEqual([])
  })

  it('onPageHide is not called when nothing is pending', () => {
    const onPageHide = vi.fn()
    renderHook(() => useKeyedDebouncedSave<number>(() => {}, 500, { onPageHide }))
    pageHide()
    expect(onPageHide).not.toHaveBeenCalled()
  })

  it('unmount saves every pending key; the pagehide listener is removed', () => {
    const save = vi.fn()
    const { result, unmount } = renderHook(() => useKeyedDebouncedSave<number>(save, 500))
    act(() => {
      result.current.schedule(3)
      result.current.schedule(4)
    })
    unmount()
    expect(save.mock.calls).toEqual([[3], [4]])
    pageHide()
    expect(save).toHaveBeenCalledTimes(2)
  })

  it('cancelAll drops everything', () => {
    const save = vi.fn()
    const { result, unmount } = renderHook(() => useKeyedDebouncedSave<number>(save, 500))
    act(() => {
      result.current.schedule(1)
    })
    act(() => {
      result.current.cancelAll()
    })
    unmount()
    expect(save).not.toHaveBeenCalled()
  })
})
