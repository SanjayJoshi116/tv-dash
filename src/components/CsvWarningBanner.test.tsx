// @vitest-environment jsdom
import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { CsvWarningBanner } from './CsvWarningBanner'
import { getSettings, resetSettings } from '../utils/settings'
import { hashWarnings } from '../utils/hash'
import type { CsvWarning } from '../utils/parseSeriesCsv'

const warning = (record: number, reason: CsvWarning['reason'] = 'field-count'): CsvWarning =>
  ({ record, name: null, tvId: null, reason, message: `Skipped record ${record}: wrong number of fields` })
const TWELVE = Array.from({ length: 12 }, (_, i) => warning(i + 1))
const TWELVE_TEXT = TWELVE.map(w => w.message)

beforeEach(() => localStorage.clear())
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('shows the first 3 and "Show all N"; expanded lists every warning, no console hint', () => {
  render(<CsvWarningBanner warnings={TWELVE} />)
  expect(screen.getByText('12 rows in tv_series.csv skipped')).toBeTruthy()
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
  expect(screen.queryByText(/console/)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Show all 12' }))
  expect(screen.getAllByRole('listitem')).toHaveLength(12)
  expect(screen.queryByRole('button', { name: /Show all/ })).toBeNull()
})

it('Copy writes every warning, one per line', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  render(<CsvWarningBanner warnings={TWELVE} />)
  fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
  expect(writeText).toHaveBeenCalledWith(TWELVE_TEXT.join('\n'))
  expect(await screen.findByText('Copied')).toBeTruthy()
})

it('dismiss saves the set hash: same set stays hidden after a remount, a different set shows, reset shows', () => {
  const { unmount } = render(<CsvWarningBanner warnings={TWELVE} />)
  fireEvent.click(screen.getByRole('button', { name: /close/i }))
  expect(screen.queryByText('12 rows in tv_series.csv skipped')).toBeNull()
  // Same hash as the plain string list hashed before warnings were structured
  expect(getSettings().dismissedWarnings).toBe(hashWarnings(TWELVE_TEXT))
  unmount()

  // Reload with the same CSV (a new array, same content)
  const again = render(<CsvWarningBanner warnings={[...TWELVE]} />)
  expect(screen.queryByText(/skipped/)).toBeNull()
  again.unmount()

  // A new problem → shown
  const changed = render(<CsvWarningBanner warnings={[...TWELVE, { ...warning(13, 'duplicate-id'), message: 'Skipped record 13: duplicate TV ID' }]} />)
  expect(screen.getByText('13 rows in tv_series.csv skipped')).toBeTruthy()
  changed.unmount()

  resetSettings()
  render(<CsvWarningBanner warnings={TWELVE} />)
  expect(screen.getByText('12 rows in tv_series.csv skipped')).toBeTruthy()
})

it('summarizes the warnings by reason', () => {
  render(<CsvWarningBanner warnings={[warning(1), warning(2, 'duplicate-id'), warning(3, 'duplicate-id')]} />)
  expect(screen.getByText('1 wrong field count · 2 duplicate TV IDs')).toBeTruthy()
})
