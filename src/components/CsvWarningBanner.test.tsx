// @vitest-environment jsdom
import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { CsvWarningBanner } from './CsvWarningBanner'
import { getSettings, resetSettings } from '../utils/settings'
import { hashWarnings } from '../utils/hash'
import type { CsvWarning } from '../utils/parseSeriesCsv'

const warning = (record: number, reason: CsvWarning['reason'] = 'field-count'): CsvWarning => ({
  record,
  name: null,
  tvId: null,
  reason,
  message: `Skipped record ${record}: wrong number of fields`,
})
const notice = (
  record: number,
  reason: CsvWarning['reason'] = 'episodes-over-total'
): CsvWarning => ({
  record,
  name: 'Show',
  tvId: record,
  reason,
  message: `tv_series.csv: record ${record} (Show) — inconsistent`,
})
const TWELVE = Array.from({ length: 12 }, (_, i) => warning(i + 1))
const TWELVE_TEXT = TWELVE.map((w) => w.message)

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
  const changed = render(
    <CsvWarningBanner
      warnings={[
        ...TWELVE,
        { ...warning(13, 'duplicate-id'), message: 'Skipped record 13: duplicate TV ID' },
      ]}
    />
  )
  expect(screen.getByText('13 rows in tv_series.csv skipped')).toBeTruthy()
  changed.unmount()

  resetSettings()
  render(<CsvWarningBanner warnings={TWELVE} />)
  expect(screen.getByText('12 rows in tv_series.csv skipped')).toBeTruthy()
})

it('summarizes the warnings by reason', () => {
  render(
    <CsvWarningBanner
      warnings={[warning(1), warning(2, 'duplicate-id'), warning(3, 'duplicate-id')]}
    />
  )
  expect(screen.getByText('1 wrong field count · 2 duplicate TV IDs')).toBeTruthy()
})

it('counts skipped and inconsistent rows separately; notices are summarized after skips', () => {
  render(
    <CsvWarningBanner
      warnings={[
        warning(1),
        warning(2, 'duplicate-id'),
        notice(3),
        notice(4, 'bad-date'),
        notice(5, 'bad-date'),
      ]}
    />
  )
  expect(
    screen.getByText('2 rows in tv_series.csv skipped · 3 rows look inconsistent')
  ).toBeTruthy()
  expect(
    screen.getByText(
      '1 wrong field count · 1 duplicate TV ID · 1 episodes watched over total · 2 unreadable first air dates'
    )
  ).toBeTruthy()
  expect(document.querySelector('.ant-alert-warning')).toBeTruthy()
})

it('counts rows, not warnings: several notices on one row are one inconsistent row', () => {
  render(
    <CsvWarningBanner
      warnings={[notice(4), notice(4, 'bad-date'), notice(4, 'negative-value'), notice(6)]}
    />
  )
  expect(screen.getByText('2 rows in tv_series.csv look inconsistent')).toBeTruthy()
})

it("lists and copies a notice's values, but dismissal ignores them", () => {
  const withValues = (detail: string) => [{ ...notice(1), detail }]
  const { unmount } = render(<CsvWarningBanner warnings={withValues('24 watched, 13 total')} />)
  expect(
    screen.getByText('tv_series.csv: record 1 (Show) — inconsistent (24 watched, 13 total)')
  ).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /close/i }))
  unmount()
  // The values changed (a season was added), the problem didn't: still dismissed
  render(<CsvWarningBanner warnings={withValues('36 watched, 25 total')} />)
  expect(document.querySelector('#csv-warnings')).toBeNull()
})

it('a notice-only banner is informational', () => {
  render(<CsvWarningBanner warnings={[notice(1, 'bad-date')]} />)
  expect(screen.getByText('1 row in tv_series.csv looks inconsistent')).toBeTruthy()
  expect(document.querySelector('.ant-alert-info')).toBeTruthy()
  expect(document.querySelector('.ant-alert-warning')).toBeNull()
})

it('caps notices per reason: 50 listed + a "more" line, summary / hash cover all (v0.4.124)', async () => {
  const many = Array.from({ length: 120 }, (_, i) => notice(i + 1, 'bad-date'))
  const all = [warning(500), ...many]
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  render(<CsvWarningBanner warnings={all} />)
  expect(screen.getByText('1 wrong field count · 120 unreadable first air dates')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Show all 121' }))
  const items = screen.getAllByRole('listitem')
  expect(items).toHaveLength(1 + 50 + 1)
  expect(items[items.length - 1]!.textContent).toBe('+ 70 more unreadable first air dates')
  fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
  const copied = (writeText.mock.calls[0]![0] as string).split('\n')
  expect(copied).toHaveLength(52)
  expect(copied[51]).toBe('+ 70 more unreadable first air dates')
  fireEvent.click(screen.getByRole('button', { name: /close/i }))
  expect(getSettings().dismissedWarnings).toBe(hashWarnings(all.map((w) => w.message)))
})
