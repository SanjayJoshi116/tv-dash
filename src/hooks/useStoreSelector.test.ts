// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useStoreSelector, type ExternalStore } from './useStoreSelector'

// A tiny store: replace the snapshot, notify
function makeStore<S>(initial: S) {
  let snapshot = initial
  const listeners = new Set<() => void>()
  const store: ExternalStore<S> = {
    subscribe: (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    getSnapshot: () => snapshot,
  }
  return {
    store,
    listeners,
    set(next: S) {
      snapshot = next
      listeners.forEach((l) => l())
    },
  }
}

type State = { a: { n: number }; b: number }
const selectA = (s: State) => ({ value: s.a.n })
const sameValue = (x: { value: number }, y: { value: number }) => x.value === y.value

describe('useStoreSelector', () => {
  it('re-renders only when the selected slice changes (equality on a fresh object)', () => {
    const s = makeStore<State>({ a: { n: 1 }, b: 0 })
    let renders = 0
    const { result } = renderHook(() => {
      renders++
      return useStoreSelector(s.store, selectA, sameValue)
    })
    const first = result.current
    act(() => s.set({ a: { n: 1 }, b: 1 }))
    expect(renders).toBe(1)
    expect(result.current).toBe(first)
    act(() => s.set({ a: { n: 2 }, b: 1 }))
    expect(renders).toBe(2)
    expect(result.current).toEqual({ value: 2 })
  })

  it('a new selector (e.g. another id) is applied on that render', () => {
    const s = makeStore<State>({ a: { n: 1 }, b: 5 })
    const { result, rerender } = renderHook(({ pick }) => useStoreSelector(s.store, pick), {
      initialProps: { pick: (st: State) => st.a.n },
    })
    expect(result.current).toBe(1)
    rerender({ pick: (st: State) => st.b })
    expect(result.current).toBe(5)
  })

  it('unsubscribes on unmount', () => {
    const s = makeStore<State>({ a: { n: 1 }, b: 0 })
    const { unmount } = renderHook(() => useStoreSelector(s.store, selectA, sameValue))
    expect(s.listeners.size).toBe(1)
    unmount()
    expect(s.listeners.size).toBe(0)
  })
})
