// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { LOADING_DELAY_MS, LoadingState } from './LoadingState'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it('nothing visible before 200ms, the spinner after', () => {
  vi.useFakeTimers()
  render(<LoadingState tip="Loading shows" />)
  act(() => { vi.advanceTimersByTime(LOADING_DELAY_MS - 50) })
  expect(screen.queryByText('Loading shows')).toBeNull()
  act(() => { vi.advanceTimersByTime(100) })
  expect(screen.getByText('Loading shows')).toBeTruthy()
})
