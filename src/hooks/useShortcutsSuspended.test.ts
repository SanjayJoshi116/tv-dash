// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import {
  getShortcutsSuspended,
  subscribeShortcutsSuspended,
  suspendShortcuts,
  useShortcutsSuspended,
  useSuspendShortcuts,
} from './useShortcutsSuspended'

describe('shortcut suspension counter', () => {
  it('suspended while any hold is taken; notifies on the edges only', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeShortcutsSuspended(listener)
    const releaseA = suspendShortcuts()
    const releaseB = suspendShortcuts()
    expect(getShortcutsSuspended()).toBe(true)
    releaseA()
    releaseA() // idempotent
    expect(getShortcutsSuspended()).toBe(true)
    releaseB()
    expect(getShortcutsSuspended()).toBe(false)
    expect(listener).toHaveBeenCalledTimes(2)
    unsubscribe()
  })

  it('useSuspendShortcuts holds while active, releases on close and unmount', () => {
    const { result } = renderHook(() => useShortcutsSuspended())
    const hold = renderHook(({ active }) => useSuspendShortcuts(active), {
      initialProps: { active: false },
    })
    expect(result.current).toBe(false)
    act(() => hold.rerender({ active: true }))
    expect(result.current).toBe(true)
    act(() => hold.rerender({ active: false }))
    expect(result.current).toBe(false)
    act(() => hold.rerender({ active: true }))
    act(() => hold.unmount())
    expect(result.current).toBe(false)
  })
})
