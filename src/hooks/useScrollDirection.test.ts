// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useScrollDirection } from './useScrollDirection'

afterEach(() => {
  vi.restoreAllMocks()
})

// A scroll container whose scrollTop the test sets
function scroller(initialTop = 0) {
  const el = document.createElement('div')
  let top = initialTop
  Object.defineProperty(el, 'scrollTop', { get: () => top, configurable: true })
  return {
    ref: { current: el },
    scrollTo(y: number) {
      top = y
      act(() => {
        el.dispatchEvent(new Event('scroll'))
      })
    },
  }
}

describe('useScrollDirection', () => {
  it('starts visible; scrolling down more than the threshold hides, up shows', () => {
    const s = scroller()
    const { result } = renderHook(() => useScrollDirection(s.ref))
    expect(result.current[0]).toBe(true)
    s.scrollTo(100)
    expect(result.current[0]).toBe(false)
    s.scrollTo(80)
    expect(result.current[0]).toBe(true)
  })

  it('small deltas keep the current state', () => {
    const s = scroller()
    const { result } = renderHook(() => useScrollDirection(s.ref))
    s.scrollTo(100)
    s.scrollTo(95)
    expect(result.current[0]).toBe(false)
    s.scrollTo(103)
    expect(result.current[0]).toBe(false)
  })

  it('always visible near the top', () => {
    const s = scroller()
    const { result } = renderHook(() => useScrollDirection(s.ref))
    s.scrollTo(200)
    expect(result.current[0]).toBe(false)
    s.scrollTo(210)
    s.scrollTo(20)
    expect(result.current[0]).toBe(true)
  })

  it('mounted on a scrolled container: scroll-anchoring jumps are ignored for 800ms', () => {
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    const s = scroller(500)
    const { result } = renderHook(() => useScrollDirection(s.ref))
    s.scrollTo(900)
    expect(result.current[0]).toBe(true)
    now += 801
    s.scrollTo(1000)
    expect(result.current[0]).toBe(false)
  })

  it('mounted at the top: reacts at once', () => {
    vi.spyOn(performance, 'now').mockReturnValue(1000)
    const s = scroller(0)
    const { result } = renderHook(() => useScrollDirection(s.ref))
    s.scrollTo(300)
    expect(result.current[0]).toBe(false)
  })

  it('a new resetKey shows it again; show() too', () => {
    const s = scroller()
    const { result, rerender } = renderHook(({ k }) => useScrollDirection(s.ref, { resetKey: k }), {
      initialProps: { k: '/a' },
    })
    s.scrollTo(300)
    expect(result.current[0]).toBe(false)
    rerender({ k: '/b' })
    expect(result.current[0]).toBe(true)
    s.scrollTo(600)
    expect(result.current[0]).toBe(false)
    act(() => result.current[1]())
    expect(result.current[0]).toBe(true)
  })

  it('re-renders only when visibility flips', () => {
    const s = scroller()
    let renders = 0
    renderHook(() => {
      renders++
      return useScrollDirection(s.ref)
    })
    s.scrollTo(100) // flips to hidden
    const afterFlip = renders
    s.scrollTo(200)
    s.scrollTo(300)
    expect(renders).toBe(afterFlip)
  })
})
