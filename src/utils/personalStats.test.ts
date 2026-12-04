import { describe, it, expect } from 'vitest'
import { personalRatingRows } from './personalStats'
import { parsePersonal } from './personal'
import { makeSeries } from './series.fixture'

describe('personalRatingRows', () => {
  const data = [
    makeSeries({ tvId: 1, name: 'A', voteAverage: 8.44 }),
    makeSeries({ tvId: 2, name: 'B', voteAverage: 6 }),
    makeSeries({ tvId: 3, name: 'C', voteAverage: null }),
    makeSeries({ tvId: 4, name: 'D', voteAverage: 7 }),
    makeSeries({ tvId: 5, name: 'E', voteAverage: 5 }),
  ]
  const personal = parsePersonal({
    '1': { myRating: 3, updatedAt: 1 },
    '2': { myRating: 7, updatedAt: 1 },
    '3': { myRating: 9, updatedAt: 1 }, // no TMDB rating → not compared
    '4': { myRating: 8, updatedAt: 1 },
    '5': { favorite: true, updatedAt: 1 }, // not rated by the user
  })

  it('points: shows with both ratings, TMDB as displayed', () => {
    expect(personalRatingRows(data, personal).points).toEqual([
      { x: 8.4, y: 3, name: 'A', tvId: 1 },
      { x: 6, y: 7, name: 'B', tvId: 2 },
      { x: 7, y: 8, name: 'D', tvId: 4 },
    ])
  })

  it('disagreements: biggest gap first, ties → later row', () => {
    expect(personalRatingRows(data, personal).disagreements.map((d) => [d.name, d.gap])).toEqual([
      ['A', 5.4],
      ['D', 1],
      ['B', 1],
    ])
  })

  it('equal ratings are a point but not a disagreement', () => {
    const same = [makeSeries({ tvId: 1, name: 'Same', voteAverage: 8 })]
    const rows = personalRatingRows(same, parsePersonal({ '1': { myRating: 8, updatedAt: 1 } }))
    expect(rows.points).toHaveLength(1)
    expect(rows.disagreements).toEqual([])
  })

  it('nothing rated → empty', () => {
    expect(personalRatingRows(data, parsePersonal({}))).toEqual({ points: [], disagreements: [] })
  })

  it('at most five disagreements', () => {
    const many = Array.from({ length: 8 }, (_, i) => makeSeries({ tvId: i + 1, voteAverage: 5 }))
    const p = parsePersonal(
      Object.fromEntries(many.map((s) => [String(s.tvId), { myRating: 10, updatedAt: 1 }]))
    )
    expect(personalRatingRows(many, p).disagreements).toHaveLength(5)
  })
})
