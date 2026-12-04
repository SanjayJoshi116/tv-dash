// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useSidebarCollapsed } from './useSidebarCollapsed'
import { SIDEBAR_KEY } from '../utils/settings'

beforeEach(() => {
  localStorage.clear()
})
afterEach(() => {
  vi.restoreAllMocks()
})

describe('useSidebarCollapsed', () => {
  it('reads the saved state', () => {
    localStorage.setItem(SIDEBAR_KEY, 'true')
    expect(renderHook(() => useSidebarCollapsed()).result.current[0]).toBe(true)
  })

  it('expanded when nothing (or anything but "true") is saved', () => {
    expect(renderHook(() => useSidebarCollapsed()).result.current[0]).toBe(false)
    localStorage.setItem(SIDEBAR_KEY, 'yes')
    expect(renderHook(() => useSidebarCollapsed()).result.current[0]).toBe(false)
  })

  it('a change applies and is saved under its own key', () => {
    const { result } = renderHook(() => useSidebarCollapsed())
    act(() => result.current[1](true))
    expect(result.current[0]).toBe(true)
    expect(localStorage.getItem(SIDEBAR_KEY)).toBe('true')
    act(() => result.current[1](false))
    expect(localStorage.getItem(SIDEBAR_KEY)).toBe('false')
  })

  it('blocked storage: expanded, and a change still applies', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const { result } = renderHook(() => useSidebarCollapsed())
    expect(result.current[0]).toBe(false)
    act(() => result.current[1](true))
    expect(result.current[0]).toBe(true)
  })
})
