import { describe, expect, it } from 'vitest'
import { makeSeries } from './series.fixture'
import {
  FALLBACK_MEAN_RATING,
  FAVORITE_WEIGHT,
  pickerCandidates,
  pickerGenres,
  pickerMean,
  pickerPool,
  pickerWeight,
  pickWeighted,
  withPickerMode,
  normalizePickerOptions,
  pickerChipPool,
} from './picker'

// 10 episodes each: watched 0 = not started, 4 = in progress, 10 = completed
const show = (tvId: number, watched: number, genres: string[], voteAverage: number | null = 7) =>
  makeSeries({
    tvId,
    name: `S${tvId}`,
    episodesWatched: watched,
    totalEpisodes: 10,
    genres,
    voteAverage,
  })

const data = [
  show(1, 0, ['Crime']),
  show(2, 4, ['Crime', 'Drama']),
  show(3, 10, ['Crime']), // completed
  show(4, 4, ['Comedy']),
  show(5, 0, ['Drama']),
]
const ids = (list: readonly { tvId: number }[]) => list.map((s) => s.tvId)

describe('picker pool', () => {
  it('never includes completed shows', () => {
    expect(ids(pickerPool(data, 'either'))).toEqual([1, 2, 4, 5])
  })

  it('mode: continue = in progress, start = not started', () => {
    expect(ids(pickerPool(data, 'continue'))).toEqual([2, 4])
    expect(ids(pickerPool(data, 'start'))).toEqual([1, 5])
  })

  it('genres narrow to any of the chosen ones', () => {
    expect(
      ids(pickerCandidates(data, { mode: 'continue', genres: ['Crime'], favoritesOnly: false }))
    ).toEqual([2])
    expect(
      ids(
        pickerCandidates(data, {
          mode: 'either',
          genres: ['Comedy', 'Drama'],
          favoritesOnly: false,
        })
      )
    ).toEqual([2, 4, 5])
    expect(
      pickerCandidates(data, { mode: 'start', genres: ['Comedy'], favoritesOnly: false })
    ).toEqual([])
  })

  it('chip genres come from the pool, most shows first', () => {
    expect(pickerGenres(pickerPool(data, 'either'))).toEqual(['Crime', 'Drama', 'Comedy'])
    expect(pickerGenres(pickerPool(data, 'start'))).toEqual(['Crime', 'Drama'])
  })

  it('switching mode drops selected genres the new pool lacks (their chips are gone)', () => {
    expect(
      withPickerMode(
        data,
        { mode: 'either', genres: ['Comedy', 'Drama'], favoritesOnly: false },
        'start'
      )
    ).toEqual({ mode: 'start', genres: ['Drama'], favoritesOnly: false })
    expect(
      withPickerMode(data, { mode: 'start', genres: ['Drama'], favoritesOnly: false }, 'either')
    ).toEqual({ mode: 'either', genres: ['Drama'], favoritesOnly: false })
  })
})

describe('weights', () => {
  it('higher rating → larger weight; at or below 5 → 1', () => {
    const w = (v: number | null) => pickerWeight(show(1, 0, [], v), 7)
    expect(w(9)).toBeGreaterThan(w(6))
    expect(w(9) / w(6)).toBeCloseTo(17 / 2)
    expect(w(5)).toBe(1)
    expect(w(2)).toBe(1)
  })

  it('unknown rating = the mean', () => {
    expect(pickerWeight(show(1, 0, [], null), 8)).toBe(pickerWeight(show(1, 0, [], 8), 8))
  })

  it('pickerMean: library average, fallback when nothing is rated', () => {
    expect(pickerMean([show(1, 0, [], 6), show(2, 0, [], 8)])).toBe(7)
    expect(pickerMean([show(1, 0, [], null)])).toBe(FALLBACK_MEAN_RATING)
  })
})

describe('pickWeighted', () => {
  // weights at mean 7: rating 5 → 1, rating 7 → 5, rating 9 → 17 (total 23)
  const a = show(1, 0, [], 5)
  const b = show(2, 0, [], 7)
  const c = show(3, 0, [], 9)

  it('maps the stub RNG onto cumulative weights', () => {
    expect(pickWeighted([a, b, c], 7, () => 0)).toBe(a)
    expect(pickWeighted([a, b, c], 7, () => 1 / 23 + 0.001)).toBe(b)
    expect(pickWeighted([a, b, c], 7, () => 6 / 23 + 0.001)).toBe(c)
    expect(pickWeighted([a, b, c], 7, () => 0.9999999)).toBe(c)
  })

  it('exclude is honored with an alternative, ignored with one candidate', () => {
    for (const r of [0, 0.5, 0.99]) expect(pickWeighted([a, b], 7, () => r, a)).toBe(b)
    expect(pickWeighted([a], 7, () => 0.5, a)).toBe(a)
  })

  it('empty pool → null', () => {
    expect(pickWeighted([], 7, () => 0.5)).toBeNull()
  })
})

describe('favorites', () => {
  const isFav = (s: { tvId: number }) => s.tvId === 4
  const opts = (mode: 'either' | 'continue' | 'start', favoritesOnly: boolean) => ({
    mode,
    genres: [],
    favoritesOnly,
  })

  it('a favorite weighs FAVORITE_WEIGHT times as much', () => {
    expect(FAVORITE_WEIGHT).toBe(2)
    expect(pickerWeight(data[3]!, 7, true)).toBe(2 * pickerWeight(data[3]!, 7))
  })

  it('the weighted draw counts the favorite double (stub RNG on cumulative weights)', () => {
    // Shows 2 and 4 (in progress), equal ratings: weights 5 and 10 → total 15
    const pool = pickerCandidates(data, opts('continue', false))
    expect(pickWeighted(pool, 7, () => 4.9 / 15, null, isFav)?.tvId).toBe(2)
    expect(pickWeighted(pool, 7, () => 5.1 / 15, null, isFav)?.tvId).toBe(4)
  })

  it('favorites only narrows the pool; no predicate → no favorites', () => {
    expect(ids(pickerCandidates(data, opts('either', true), isFav))).toEqual([4])
    expect(pickerCandidates(data, opts('either', true))).toEqual([])
  })

  it('switching to a mode without favorites turns favorites only off', () => {
    expect(withPickerMode(data, opts('either', true), 'start', isFav).favoritesOnly).toBe(false)
    expect(withPickerMode(data, opts('either', true), 'continue', isFav).favoritesOnly).toBe(true)
  })
})

describe('normalizePickerOptions', () => {
  // Favorite: show 2 (in progress, Crime + Drama) only
  const isFav = (s: { tvId: number }) => s.tvId === 2

  it('same object when nothing is stale', () => {
    const o = { mode: 'either' as const, genres: ['Crime'], favoritesOnly: true }
    expect(normalizePickerOptions(data, o, isFav)).toBe(o)
  })

  it('Favorites only narrows the chip pool and drops genres no favorite has', () => {
    expect(pickerChipPool(data, 'either', true, isFav).map((s) => s.tvId)).toEqual([2])
    expect(
      normalizePickerOptions(
        data,
        { mode: 'either', genres: ['Comedy', 'Drama'], favoritesOnly: true },
        isFav
      )
    ).toEqual({ mode: 'either', genres: ['Drama'], favoritesOnly: true })
  })

  it('Favorites only is dropped once no favorite is left (e.g. un-favorited in another tab)', () => {
    expect(
      normalizePickerOptions(
        data,
        { mode: 'either', genres: ['Comedy'], favoritesOnly: true },
        () => false
      )
    ).toEqual({ mode: 'either', genres: ['Comedy'], favoritesOnly: false })
  })
})
