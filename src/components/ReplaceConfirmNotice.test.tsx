// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ReplaceConfirmNotice, describePending } from './ReplaceConfirmNotice'

afterEach(cleanup)

const pending = {
  name: 'mine.csv',
  current: { rows: 590, skipped: 0 },
  next: { rows: 412, skipped: 0 },
  reason: 'fewer-shows',
} as const

it('states both counts and calls back on each answer', () => {
  const accept = vi.fn()
  const reject = vi.fn()
  render(<ReplaceConfirmNotice pending={pending} accept={accept} reject={reject} />)
  expect(
    screen.getByText('The new file has 412 shows instead of 590 — load it anyway?')
  ).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Load it' }))
  expect(accept).toHaveBeenCalledOnce()
  fireEvent.click(screen.getByRole('button', { name: 'Keep current' }))
  expect(reject).toHaveBeenCalledOnce()
})

it('names newly skipped rows when the show count did not drop', () => {
  expect(
    describePending({
      name: 'tv_series.csv',
      current: { rows: 100, skipped: 1 },
      next: { rows: 100, skipped: 15 },
      reason: 'more-skipped',
    })
  ).toBe('The new file skips 14 more rows than the current one — load it anyway?')
})

it('names the skipped rows when they held it, even with a few shows fewer', () => {
  expect(
    describePending({
      name: 'tv_series.csv',
      current: { rows: 100, skipped: 0 },
      next: { rows: 98, skipped: 12 },
      reason: 'more-skipped',
    })
  ).toBe('The new file skips 12 more rows than the current one — load it anyway?')
})
