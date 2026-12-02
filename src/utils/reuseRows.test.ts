import { describe, it, expect } from 'vitest'
import { reuseRows } from './reuseRows'
import { makeSeries } from './series.fixture'

const fresh = <T extends object>(o: T): T => structuredClone(o)

describe('reuseRows', () => {
  const a = makeSeries({ tvId: 1, name: 'A', genres: ['Drama'] })
  const b = makeSeries({ tvId: 2, name: 'B', genres: ['Crime', 'Drama'] })

  it('rows equal to the previous ones keep their objects; all equal → the previous array', () => {
    const prev = [a, b]
    const out = reuseRows(prev, [fresh(a), fresh(b)])
    expect(out).toBe(prev)
  })

  it('a changed field or list element → the new object; the others are kept', () => {
    const prev = [a, b]
    const changedName = { ...fresh(a), name: 'A2' }
    const out = reuseRows(prev, [changedName, fresh(b)])
    expect(out).not.toBe(prev)
    expect(out[0]).toBe(changedName)
    expect(out[1]).toBe(b)
    const changedGenre = { ...fresh(b), genres: ['Crime', 'Comedy'] }
    expect(reuseRows(prev, [fresh(a), changedGenre])[1]).toBe(changedGenre)
  })

  it('order and membership follow the new rows', () => {
    const c = makeSeries({ tvId: 3, name: 'C' })
    const out = reuseRows([a, b], [fresh(b), c])
    expect(out).toEqual([b, c])
    expect(out[0]).toBe(b)
    expect(out[1]).toBe(c)
    // Same rows, new order → a new array (order is data: CSV order = watch order)
    const swapped = reuseRows([a, b], [fresh(b), fresh(a)])
    expect(swapped[0]).toBe(b)
    expect(swapped[1]).toBe(a)
    expect(swapped).not.toEqual([a, b])
  })

  it('nothing before → the new rows as they are; neither input is mutated', () => {
    const next = [fresh(a)]
    expect(reuseRows([], next)).toBe(next)
    const prev = [a, b]
    const copy = [...prev]
    reuseRows(prev, [fresh(b)])
    expect(prev).toEqual(copy)
  })

  it('null vs a value counts as a change', () => {
    const unknown = makeSeries({ tvId: 1, name: 'A', genres: ['Drama'], voteAverage: null })
    const rated = { ...fresh(unknown), voteAverage: 8 }
    expect(reuseRows([unknown], [rated])[0]).toBe(rated)
  })
})
