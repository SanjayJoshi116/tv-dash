import { describe, expect, it } from 'vitest'
import { nextIndex } from './gridNav'

// 6 columns, 20 items: rows 0–5, 6–11, 12–17, 18–19 (partial)
const grid = { count: 20, columns: 6 }
const go = (i: number, key: string, ctrl = false) => nextIndex(i, key, { ...grid, ctrl })

describe('nextIndex', () => {
  it('each key from the middle', () => {
    expect(go(8, 'ArrowRight')).toBe(9)
    expect(go(8, 'ArrowLeft')).toBe(7)
    expect(go(8, 'ArrowDown')).toBe(14)
    expect(go(8, 'ArrowUp')).toBe(2)
    expect(go(8, 'Home')).toBe(6)
    expect(go(8, 'End')).toBe(11)
  })

  it('2nd card + Down with 6 columns → 8th card', () => {
    expect(go(1, 'ArrowDown')).toBe(7)
  })

  it('edges stop, never wrap', () => {
    expect(go(0, 'ArrowLeft')).toBe(0)
    expect(go(19, 'ArrowRight')).toBe(19)
    expect(go(3, 'ArrowUp')).toBe(3)
    expect(go(18, 'ArrowDown')).toBe(18)
    // Row ends: Right / Left continue into the next / previous row (reading order), not wrap around
    expect(go(5, 'ArrowRight')).toBe(6)
    expect(go(6, 'ArrowLeft')).toBe(5)
  })

  it('partial last row: Down from above a missing cell stays; End clamps', () => {
    expect(go(14, 'ArrowDown')).toBe(14) // 20 doesn't exist
    expect(go(13, 'ArrowDown')).toBe(19)
    expect(go(18, 'End')).toBe(19)
    expect(go(19, 'Home')).toBe(18)
  })

  it('Ctrl+Home / Ctrl+End → first / last card', () => {
    expect(go(8, 'Home', true)).toBe(0)
    expect(go(8, 'End', true)).toBe(19)
  })

  it('other keys → null (not handled)', () => {
    expect(go(8, 'Enter')).toBeNull()
    expect(go(8, ' ')).toBeNull()
    expect(go(8, 'a')).toBeNull()
    expect(go(8, 'PageDown')).toBeNull()
  })

  it('a single card: every grid key stays on it', () => {
    for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End']) {
      expect(nextIndex(0, key, { count: 1, columns: 6 })).toBe(0)
    }
  })

  it('no cards → null; an out-of-range index is clamped first', () => {
    expect(nextIndex(0, 'ArrowRight', { count: 0, columns: 6 })).toBeNull()
    expect(nextIndex(99, 'ArrowLeft', grid)).toBe(18)
  })
})
