import { describe, it, expect } from 'vitest'
import { shallowEqual } from './shallowEqual'

describe('shallowEqual', () => {
  it('same keys and values (by identity) → equal', () => {
    const list = [1, 2]
    const fn = () => {}
    expect(shallowEqual({ a: 1, list, fn }, { a: 1, list, fn })).toBe(true)
    expect(shallowEqual({}, {})).toBe(true)
  })

  it('a different value, an extra or a missing key → not equal', () => {
    expect(shallowEqual({ a: 1 }, { a: 2 })).toBe(false)
    expect(shallowEqual({ a: 1 }, { a: 1, b: undefined })).toBe(false)
    expect(
      shallowEqual<Record<string, unknown>>({ a: 1, b: undefined }, { a: 1, c: undefined })
    ).toBe(false)
    // One level only: equal-looking nested objects are different values
    expect(shallowEqual({ a: [1] }, { a: [1] })).toBe(false)
  })

  it('compares with Object.is (NaN equal, +0 / -0 not)', () => {
    expect(shallowEqual({ a: NaN }, { a: NaN })).toBe(true)
    expect(shallowEqual({ a: 0 }, { a: -0 })).toBe(false)
  })

  it('non-objects compare by Object.is', () => {
    expect(shallowEqual(1, 1)).toBe(true)
    expect(shallowEqual<unknown>(1, '1')).toBe(false)
    expect(shallowEqual<unknown>(null, {})).toBe(false)
    expect(shallowEqual<unknown>(null, null)).toBe(true)
  })
})
