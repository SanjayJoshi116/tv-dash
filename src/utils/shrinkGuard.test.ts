import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { SHRINK_MIN_MORE_SKIPPED, SHRINK_MIN_ROWS, holdReason, shouldHold } from './shrinkGuard'

const size = (rows: number, skipped = 0) => ({ rows, skipped })

describe('holdReason', () => {
  it('names the rule that fired (fewer shows first)', () => {
    expect(holdReason(size(100), size(70))).toBe('fewer-shows')
    expect(holdReason(size(100, 0), size(98, 12))).toBe('more-skipped')
    expect(holdReason(size(100, 0), size(60, 20))).toBe('fewer-shows')
    expect(holdReason(size(100), size(99))).toBeNull()
  })
})

describe('shouldHold', () => {
  it('holds a library that lost ≥ 30 % and ≥ 10 shows', () => {
    expect(shouldHold(size(590), size(412))).toBe(true)
    expect(shouldHold(size(100), size(70))).toBe(true)
  })

  it('lets normal changes through', () => {
    expect(shouldHold(size(590), size(585))).toBe(false)
    // 29 % fewer
    expect(shouldHold(size(100), size(71))).toBe(false)
    // 50 % fewer but only 5 shows
    expect(shouldHold(size(10), size(5))).toBe(false)
    expect(shouldHold(size(0), size(0))).toBe(false)
    // Growth never holds
    expect(shouldHold(size(10), size(500))).toBe(false)
  })

  it(`holds ${SHRINK_MIN_MORE_SKIPPED} or more newly skipped rows`, () => {
    expect(shouldHold(size(100, 2), size(100, 12))).toBe(true)
    expect(shouldHold(size(100, 2), size(100, 11))).toBe(false)
  })

  it('property: never holds when no rows were lost and no rows newly skipped', () => {
    fc.assert(
      fc.property(
        fc.nat(10_000),
        fc.nat(10_000),
        fc.nat(100),
        (rows, extra, skipped) =>
          shouldHold(size(rows, skipped), size(rows + extra, skipped)) === false
      )
    )
  })

  it(`property: fewer than ${SHRINK_MIN_ROWS} lost shows never hold on their own`, () => {
    fc.assert(
      fc.property(
        fc.nat(10_000),
        fc.nat(SHRINK_MIN_ROWS - 1),
        (rows, lost) => shouldHold(size(rows), size(Math.max(0, rows - lost))) === false
      )
    )
  })
})
