import { describe, it, expect } from 'vitest'
import { hashWarnings } from './hash'

describe('hashWarnings', () => {
  it('stable, 8 hex digits', () => {
    expect(hashWarnings(['a', 'b'])).toBe(hashWarnings(['a', 'b']))
    expect(hashWarnings(['a', 'b'])).toMatch(/^[0-9a-f]{8}$/)
  })

  it('order- and content-sensitive', () => {
    expect(hashWarnings(['a', 'b'])).not.toBe(hashWarnings(['b', 'a']))
    expect(hashWarnings(['a', 'b'])).not.toBe(hashWarnings(['a', 'c']))
    expect(hashWarnings(['a'])).not.toBe(hashWarnings(['a', '']))
  })

  it('empty list → the FNV offset basis', () => {
    expect(hashWarnings([])).toBe('811c9dc5')
  })
})
