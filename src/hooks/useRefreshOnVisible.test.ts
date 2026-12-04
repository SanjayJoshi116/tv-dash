// @vitest-environment jsdom
import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useRefreshOnVisible } from './useRefreshOnVisible'

let visibility: DocumentVisibilityState = 'visible'
let online = true

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-01T10:00:00Z'))
  visibility = 'visible'
  online = true
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility })
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => online })
})

afterEach(() => {
  vi.useRealTimers()
})

const show = () => {
  visibility = 'visible'
  document.dispatchEvent(new Event('visibilitychange'))
}

function setup(loadedAgoMs: number, enabled = true) {
  const refresh = vi.fn(() => Promise.resolve(true))
  const hook = renderHook((props) => useRefreshOnVisible(props), {
    initialProps: { refresh, enabled, loadedAt: Date.now() - loadedAgoMs },
  })
  return { refresh, hook }
}

it('refreshes when the tab becomes visible and the data is at least 30s old', () => {
  const { refresh } = setup(30_000)
  show()
  expect(refresh).toHaveBeenCalledOnce()
})

it('does nothing for younger data', () => {
  const { refresh } = setup(10_000)
  show()
  expect(refresh).not.toHaveBeenCalled()
})

it('does nothing when hidden, offline, or not enabled (loading / error)', () => {
  const { refresh, hook } = setup(60_000)
  visibility = 'hidden'
  document.dispatchEvent(new Event('visibilitychange'))
  online = false
  show()
  hook.rerender({ refresh, enabled: false, loadedAt: Date.now() - 60_000 })
  online = true
  show()
  expect(refresh).not.toHaveBeenCalled()
})

it('uses the latest loadedAt without re-subscribing', () => {
  const add = vi.spyOn(document, 'addEventListener')
  const { refresh, hook } = setup(60_000)
  hook.rerender({ refresh, enabled: true, loadedAt: Date.now() })
  show()
  expect(refresh).not.toHaveBeenCalled()
  expect(add.mock.calls.filter((c) => c[0] === 'visibilitychange')).toHaveLength(1)
})

it('stops listening on unmount', () => {
  const { refresh, hook } = setup(60_000)
  hook.unmount()
  show()
  expect(refresh).not.toHaveBeenCalled()
})
