import { describe, it, expect } from 'vitest'
import { formatKeys, isMac } from './platform'

describe('isMac', () => {
  it('platform first, userAgent fallback', () => {
    expect(isMac({ platform: 'MacIntel', userAgent: '' })).toBe(true)
    expect(isMac({ platform: 'iPhone', userAgent: '' })).toBe(true)
    expect(isMac({ platform: 'Win32', userAgent: '' })).toBe(false)
    expect(isMac({ platform: 'Linux x86_64', userAgent: '' })).toBe(false)
    expect(isMac({ platform: '', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)' })).toBe(
      true
    )
    expect(isMac({ platform: '', userAgent: 'Mozilla/5.0 (Windows NT 10.0)' })).toBe(false)
    expect(isMac(undefined)).toBe(false)
  })
})

describe('formatKeys', () => {
  it('Mod+k → Ctrl K / ⌘ K; other keys unchanged', () => {
    expect(formatKeys('Mod+k', false)).toBe('Ctrl K')
    expect(formatKeys('Mod+k', true)).toBe('⌘ K')
    expect(formatKeys('g d', true)).toBe('g d')
    expect(formatKeys('?', false)).toBe('?')
  })
})
