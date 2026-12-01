import { describe, it, expect } from 'vitest'
import { relativeTime } from './relativeTime'

const NOW = 1_700_000_000_000
const ago = (ms: number) => relativeTime(NOW - ms, NOW)

describe('relativeTime', () => {
  it('just now under 45s (and for a clock in the future)', () => {
    expect(ago(0)).toBe('just now')
    expect(ago(44_000)).toBe('just now')
    expect(ago(-5_000)).toBe('just now')
  })

  it('minutes, hours, days', () => {
    expect(ago(45_000)).toBe('1 min ago')
    expect(ago(2 * 60_000)).toBe('2 min ago')
    expect(ago(59 * 60_000)).toBe('59 min ago')
    expect(ago(60 * 60_000)).toBe('1 h ago')
    expect(ago(5 * 3_600_000)).toBe('5 h ago')
    expect(ago(24 * 3_600_000)).toBe('1 day ago')
    expect(ago(72 * 3_600_000)).toBe('3 days ago')
  })

  it('nothing loaded → null', () => {
    expect(relativeTime(null, NOW)).toBeNull()
  })
})
