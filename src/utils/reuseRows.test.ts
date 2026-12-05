import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { isEmptyChange, reuseRows } from './reuseRows'
import { makeSeries } from './series.fixture'
import type { TvData } from '../types/series'

const fresh = <T extends object>(o: T): T => structuredClone(o)
const rows = (prev: TvData, next: TvData) => reuseRows(prev, next).rows

describe('reuseRows', () => {
  const a = makeSeries({ tvId: 1, name: 'A', genres: ['Drama'] })
  const b = makeSeries({ tvId: 2, name: 'B', genres: ['Crime', 'Drama'] })

  it('rows equal to the previous ones keep their objects; all equal → the previous array', () => {
    const prev = [a, b]
    const out = reuseRows(prev, [fresh(a), fresh(b)])
    expect(out.rows).toBe(prev)
    expect(out.change && isEmptyChange(out.change)).toBe(true)
  })

  it('a changed field or list element → the new object; the others are kept', () => {
    const prev = [a, b]
    const changedName = { ...fresh(a), name: 'A2' }
    const out = rows(prev, [changedName, fresh(b)])
    expect(out).not.toBe(prev)
    expect(out[0]).toBe(changedName)
    expect(out[1]).toBe(b)
    const changedGenre = { ...fresh(b), genres: ['Crime', 'Comedy'] }
    expect(rows(prev, [fresh(a), changedGenre])[1]).toBe(changedGenre)
  })

  it('order and membership follow the new rows', () => {
    const c = makeSeries({ tvId: 3, name: 'C' })
    const out = rows([a, b], [fresh(b), c])
    expect(out).toEqual([b, c])
    expect(out[0]).toBe(b)
    expect(out[1]).toBe(c)
    // Same rows, new order → a new array (order is data: CSV order = watch order)
    const swapped = rows([a, b], [fresh(b), fresh(a)])
    expect(swapped[0]).toBe(b)
    expect(swapped[1]).toBe(a)
    expect(swapped).not.toEqual([a, b])
  })

  it('nothing before → the new rows as they are and no change; neither input is mutated', () => {
    const next = [fresh(a)]
    expect(reuseRows([], next)).toEqual({ rows: next, change: null })
    expect(reuseRows([], next).rows).toBe(next)
    const prev = [a, b]
    const copy = [...prev]
    reuseRows(prev, [fresh(b)])
    expect(prev).toEqual(copy)
  })

  it('null vs a value counts as a change', () => {
    const unknown = makeSeries({ tvId: 1, name: 'A', genres: ['Drama'], voteAverage: null })
    const rated = { ...fresh(unknown), voteAverage: 8 }
    expect(rows([unknown], [rated])[0]).toBe(rated)
  })

  it('reports added / updated / removed by TV ID', () => {
    const c = makeSeries({ tvId: 3, name: 'C' })
    const changedB = { ...fresh(b), name: 'B2' }
    const { change } = reuseRows([a, b], [changedB, c])
    expect(change).toEqual({ added: [3], updated: [2], removed: [1] })
  })

  it('property: added + kept/updated = the new IDs; removed = old IDs not in the new rows', () => {
    const ids = fc.uniqueArray(fc.integer({ min: 1, max: 30 }), { maxLength: 12 })
    fc.assert(
      fc.property(ids, ids, fc.boolean(), (before, after, rename) => {
        const prev = before.map((id) => makeSeries({ tvId: id, name: `S${id}` }))
        const next = after.map((id) =>
          makeSeries({ tvId: id, name: rename && id % 2 === 0 ? `R${id}` : `S${id}` })
        )
        const { change } = reuseRows(prev, next)
        if (prev.length === 0) return change === null
        if (!change) return false
        const nextIds = new Set(after)
        const prevIds = new Set(before)
        return (
          change.added.every((id) => nextIds.has(id) && !prevIds.has(id)) &&
          change.updated.every((id) => nextIds.has(id) && prevIds.has(id)) &&
          change.removed.every((id) => prevIds.has(id) && !nextIds.has(id)) &&
          change.removed.length === before.filter((id) => !nextIds.has(id)).length &&
          change.added.length === after.filter((id) => !prevIds.has(id)).length
        )
      })
    )
  })
})
