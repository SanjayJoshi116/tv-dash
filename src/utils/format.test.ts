import { describe, it, expect, vi, afterEach } from 'vitest'
import { formatAxisValue, formatCompact, formatCount, formatDate, formatDuration, formatRating, formatRuntime, relativeTime, truncate } from './format'

afterEach(() => vi.unstubAllGlobals())

describe('formatRating', () => {
  it('formats one decimal, or a dash when unknown', () => {
    expect([formatRating(8), formatRating(7.25), formatRating(null)]).toEqual(['8.0', '7.3', '–'])
  })
})

describe('formatRuntime', () => {
  it('formats hours and minutes', () => {
    expect(formatRuntime(90)).toBe('1h 30m')
  })

  it('formats hours only', () => {
    expect(formatRuntime(120)).toBe('2h')
  })

  it('formats minutes only', () => {
    expect(formatRuntime(45)).toBe('45m')
  })

  it('formats zero', () => {
    expect(formatRuntime(0)).toBe('0m')
  })

  it('rounds fractional minutes', () => {
    expect(formatRuntime(125.5)).toBe('2h 6m')
    expect(formatRuntime(119.6)).toBe('2h')
  })
})

describe('truncate', () => {
  it('leaves strings at or under max unchanged', () => {
    expect(truncate('Netflix', 20)).toBe('Netflix')
    expect(truncate('a'.repeat(20), 20)).toBe('a'.repeat(20))
  })
  it('cuts long strings to max-2 chars plus ellipsis', () => {
    expect(truncate('a'.repeat(25), 20)).toBe('a'.repeat(18) + '…')
    expect(truncate('a'.repeat(19), 18)).toBe('a'.repeat(16) + '…')
  })
  it('counts emoji as one character and never splits a surrogate pair', () => {
    expect(truncate('🤖'.repeat(5), 5)).toBe('🤖'.repeat(5))
    expect(truncate('ab🤖🤖cd', 5)).toBe('ab🤖…')
  })
  it('clamps max below 2 so the result is never longer than the input', () => {
    expect(truncate('abcdef', 1)).toBe('…')
    expect(truncate('abcdef', 0)).toBe('…')
  })
})

describe('formatDuration', () => {
  it('under a day: like formatRuntime', () => {
    expect(formatDuration(45)).toBe('45m')
    expect(formatDuration(1439)).toBe('23h 59m')
  })

  it('from a day: days + hours, minutes rounded to the hour', () => {
    expect(formatDuration(1440)).toBe('1d 0h')
    expect(formatDuration(18_720)).toBe('13d 0h')
    expect(formatDuration(18_750)).toBe('13d 1h')
    expect(formatDuration(18_740)).toBe('13d 0h')
  })
})

describe('numbers', () => {
  it('formatCount groups with commas in en-US', () => {
    expect(formatCount(1234)).toBe('1,234')
    expect(formatCount(1234567)).toBe('1,234,567')
  })

  it('ignores the browser language (formatters are built with a pinned locale)', () => {
    vi.stubGlobal('navigator', { language: 'de-DE', languages: ['de-DE'] })
    expect(formatCount(1234)).toBe('1,234')
    expect(formatDate('2020-01-05')).toBe('Jan 5, 2020')
  })

  it('formatDate shows only strict YYYY-MM-DD dates; anything else is a dash, never a shifted day', () => {
    expect(formatDate(' 2021-05-03 ')).toBe('May 3, 2021')
    for (const s of ['', 'N/A', '2021-5-3', '20/01/2008', '2021-02-30', 'March 5, 2020']) expect(formatDate(s), s).toBe('–')
  })

  it('formatCompact and the axis rule (compact from 10,000)', () => {
    expect(formatCompact(12_300)).toBe('12.3K')
    expect(formatAxisValue(9_999)).toBe('9,999')
    expect(formatAxisValue(12_300)).toBe('12.3K')
    expect(formatAxisValue(0)).toBe('0')
  })
})

describe('formatDate', () => {
  it('formats YYYY-MM-DD in UTC; blank / garbage → dash', () => {
    expect(formatDate('2008-01-20')).toBe('Jan 20, 2008')
    expect(formatDate('')).toBe('–')
    expect(formatDate('soon')).toBe('–')
  })
})

const NOW = 1_700_000_000_000
const ago = (ms: number) => relativeTime(NOW - ms, NOW)

describe('relativeTime', () => {
  it('just now under 45s (and for a clock in the future)', () => {
    expect(ago(0)).toBe('just now')
    expect(ago(44_000)).toBe('just now')
    expect(ago(-5_000)).toBe('just now')
  })

  it('minutes, hours, days in natural English', () => {
    expect(ago(45_000)).toBe('1 minute ago')
    expect(ago(2 * 60_000)).toBe('2 minutes ago')
    expect(ago(59 * 60_000)).toBe('59 minutes ago')
    expect(ago(60 * 60_000)).toBe('1 hour ago')
    expect(ago(5 * 3_600_000)).toBe('5 hours ago')
    // Elapsed time, never the calendar word "yesterday"
    expect(ago(24 * 3_600_000)).toBe('1 day ago')
    expect(ago(26 * 3_600_000)).toBe('1 day ago')
    expect(ago(72 * 3_600_000)).toBe('3 days ago')
  })

  it('nothing loaded → null', () => {
    expect(relativeTime(null, NOW)).toBeNull()
  })
})
