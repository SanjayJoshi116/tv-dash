// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useFirstChartMark } from './useFirstChartMark'
import { markFirstChart } from '../utils/loadTiming'

vi.mock('../utils/loadTiming', () => ({ markFirstChart: vi.fn() }))

beforeEach(() => {
  vi.mocked(markFirstChart).mockClear()
})

describe('useFirstChartMark', () => {
  it('marks once after the first commit when enabled (default)', () => {
    const { rerender } = renderHook(() => useFirstChartMark())
    rerender()
    expect(markFirstChart).toHaveBeenCalledOnce()
  })

  it('never marks while disabled', () => {
    const { rerender } = renderHook(() => useFirstChartMark(false))
    rerender()
    expect(markFirstChart).not.toHaveBeenCalled()
  })

  it('marks once when it turns enabled', () => {
    const { rerender } = renderHook(({ on }) => useFirstChartMark(on), {
      initialProps: { on: false },
    })
    expect(markFirstChart).not.toHaveBeenCalled()
    rerender({ on: true })
    rerender({ on: true })
    expect(markFirstChart).toHaveBeenCalledOnce()
  })
})
