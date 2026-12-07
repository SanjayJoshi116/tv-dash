import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  describeChange,
  countLabel,
  formatAxisValue,
  formatBytes,
  formatCompact,
  formatCount,
  formatDate,
  formatDuration,
  formatDurationAxis,
  formatLoadTiming,
  formatRating,
  formatRelativeDays,
  formatRuntime,
  isIsoDate,
  localDayKey,
  posterInitials,
  relativeTime,
  truncate,
} from './format'
import { isoDate, tvId } from './series.fixture'
import { showName } from './derive'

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
    expect(formatDate(isoDate('2020-01-05'))).toBe('Jan 5, 2020')
  })

  it('isIsoDate accepts only real YYYY-MM-DD dates (the parser turns anything else into null)', () => {
    expect(isIsoDate('2021-05-03')).toBe(true)
    for (const s of [
      '',
      'N/A',
      ' 2021-05-03 ',
      '2021-5-3',
      '20/01/2008',
      '2021-02-30',
      'March 5, 2020',
    ])
      expect(isIsoDate(s), s).toBe(false)
  })

  it('formatCompact and the axis rule (compact from 10,000)', () => {
    expect(formatCompact(12_300)).toBe('12.3K')
    expect(formatAxisValue(9_999)).toBe('9,999')
    expect(formatAxisValue(12_300)).toBe('12.3K')
    expect(formatAxisValue(0)).toBe('0')
  })
})

describe('formatDate', () => {
  it('formats a parsed date in UTC (never a shifted day); unknown → dash', () => {
    expect(formatDate(isoDate('2008-01-20'))).toBe('Jan 20, 2008')
    expect(formatDate(null)).toBe('–')
  })
})

describe('formatRelativeDays', () => {
  it('local calendar days: today, 1 day ago, n days ago; the future reads as today', () => {
    const now = new Date(2026, 11, 7, 9).getTime()
    expect(formatRelativeDays(new Date(2026, 11, 7, 0, 1).getTime(), now)).toBe('today')
    expect(formatRelativeDays(new Date(2026, 11, 6, 23, 59).getTime(), now)).toBe('1 day ago')
    expect(formatRelativeDays(new Date(2026, 9, 28, 12).getTime(), now)).toBe('40 days ago')
    expect(formatRelativeDays(now + 60_000, now)).toBe('today')
  })
})

describe('localDayKey', () => {
  it('local calendar day, zero-padded', () => {
    expect(localDayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(localDayKey(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31')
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

describe('countLabel', () => {
  it('groups the count; singular only for exactly 1', () => {
    expect(countLabel(1, ['show', 'shows'])).toBe('1 show')
    expect(countLabel(0, ['show', 'shows'])).toBe('0 shows')
    expect(countLabel(1234, ['close match', 'close matches'])).toBe('1,234 close matches')
  })
})

describe('formatDurationAxis', () => {
  it('whole hours under a day, whole days from 24 h — like formatDuration', () => {
    expect(formatDurationAxis(0)).toBe('0h')
    expect(formatDurationAxis(59)).toBe('1h')
    expect(formatDurationAxis(300)).toBe('5h')
    expect(formatDurationAxis(18_720)).toBe('13d')
    expect(formatDuration(18_720)).toBe('13d 0h')
  })
})

describe('formatBytes', () => {
  it('B / KB / MB', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(860_000)).toBe('840 KB')
    expect(formatBytes(1_048_575)).toBe('1,024 KB')
    expect(formatBytes(2.3 * 1024 * 1024)).toBe('2.3 MB')
  })
})

describe('formatLoadTiming', () => {
  it('rounds to whole milliseconds and names the worker', () => {
    expect(
      formatLoadTiming({ origin: 'network', fetchMs: 84.4, parseMs: 30.6, worker: false })
    ).toBe('fetch 84 ms · parse 31 ms')
    expect(formatLoadTiming({ origin: 'local', fetchMs: 3, parseMs: 420, worker: true })).toBe(
      'fetch 3 ms · parse 420 ms (worker)'
    )
    expect(formatLoadTiming({ origin: 'network', fetchMs: 12, parseMs: null, worker: false })).toBe(
      'fetch 12 ms'
    )
  })
})

// v0.4.131: the Intl formatters are created on first use, never at import
describe('lazy Intl formatters', () => {
  it('importing the module constructs no formatter; each is constructed once, on first use', async () => {
    const made: string[] = []
    const counted = <T extends object>(name: string, ctor: T): T =>
      new Proxy(ctor, {
        construct: (target, args) => {
          made.push(name)
          return Reflect.construct(target as never, args)
        },
      })
    vi.stubGlobal(
      'Intl',
      Object.create(Intl, {
        NumberFormat: { value: counted('NumberFormat', Intl.NumberFormat) },
        RelativeTimeFormat: { value: counted('RelativeTimeFormat', Intl.RelativeTimeFormat) },
        DateTimeFormat: { value: counted('DateTimeFormat', Intl.DateTimeFormat) },
      })
    )
    vi.resetModules()
    const fresh = await import('./format')
    expect(made).toEqual([])
    expect(fresh.formatCount(1234)).toBe('1,234')
    expect(fresh.formatCount(5)).toBe('5')
    expect(made).toEqual(['NumberFormat'])
    expect(fresh.formatDate(isoDate('2021-05-03'))).toBe(formatDate(isoDate('2021-05-03')))
    expect(made).toEqual(['NumberFormat', 'DateTimeFormat'])
  })
})

describe('describeChange', () => {
  const ids = (...n: number[]) => n.map(tvId)
  it('counts each kind, the noun on the first part only', () => {
    expect(describeChange({ added: ids(1, 2), updated: ids(3), removed: [] })).toBe(
      '2 shows added, 1 updated'
    )
    expect(describeChange({ added: [], updated: [], removed: ids(4) })).toBe('1 show removed')
    expect(describeChange({ added: ids(1), updated: ids(2), removed: ids(3, 4) })).toBe(
      '1 show added, 1 updated, 2 removed'
    )
  })
  it('nothing changed → "No changes"', () => {
    expect(describeChange({ added: [], updated: [], removed: [] })).toBe('No changes')
  })
})

describe('posterInitials', () => {
  it('two words → two initials, upper-cased', () => {
    expect(posterInitials('Harbor Lights', 2)).toBe('HL')
    expect(posterInitials('  breaking   bad  ', 2)).toBe('BB')
  })

  it('skips a leading article only when more words follow', () => {
    expect(posterInitials('The Long Night', 2)).toBe('LN')
    expect(posterInitials('A Very English Scandal', 2)).toBe('VE')
    expect(posterInitials('an idea', 2)).toBe('I')
    expect(posterInitials('The', 2)).toBe('T')
  })

  it('a single word → one initial; max 1 → one initial', () => {
    expect(posterInitials('Severance', 2)).toBe('S')
    expect(posterInitials('Harbor Lights', 1)).toBe('H')
  })

  it('first grapheme: accented and CJK names', () => {
    expect(posterInitials('élite Squad', 2)).toBe('ÉS')
    expect(posterInitials('Élite', 2)).toBe('É') // combining accent stays with its letter
    expect(posterInitials('進撃の巨人', 2)).toBe('進')
  })

  it('a blank name reads as the "Untitled show" from showName', () => {
    expect(posterInitials(showName({ name: '' }), 2)).toBe('US')
  })

  it('without Intl.Segmenter (Firefox < 125): the first code point, no throw', async () => {
    // Intl's members are non-enumerable: inherit them, shadow only Segmenter
    vi.stubGlobal(
      'Intl',
      Object.assign(Object.create(Intl) as typeof Intl, { Segmenter: undefined })
    )
    vi.resetModules() // a fresh module: the segmenter is created (or not) on first use
    const { posterInitials: fresh } = await import('./format')
    expect(fresh('Harbor Lights', 2)).toBe('HL')
    expect(fresh('進撃の巨人', 2)).toBe('進')
  })
})
