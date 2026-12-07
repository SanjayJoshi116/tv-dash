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
  budgetWeight,
  BUDGET_FINISH_WEIGHT,
  BUDGET_FIT_WEIGHT,
  BUDGET_LONG_WEIGHT,
  BUDGET_UNKNOWN_WEIGHT,
  DEFAULT_PICKER_OPTIONS,
  PICKER_BUDGETS,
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
      ids(
        pickerCandidates(data, {
          mode: 'continue',
          genres: ['Crime'],
          favoritesOnly: false,
          budget: 'any',
        })
      )
    ).toEqual([2])
    expect(
      ids(
        pickerCandidates(data, {
          mode: 'either',
          genres: ['Comedy', 'Drama'],
          favoritesOnly: false,
          budget: 'any',
        })
      )
    ).toEqual([2, 4, 5])
    expect(
      pickerCandidates(data, {
        mode: 'start',
        genres: ['Comedy'],
        favoritesOnly: false,
        budget: 'any',
      })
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
        { mode: 'either', genres: ['Comedy', 'Drama'], favoritesOnly: false, budget: 'any' },
        'start'
      )
    ).toEqual({ mode: 'start', genres: ['Drama'], favoritesOnly: false, budget: 'any' })
    expect(
      withPickerMode(
        data,
        { mode: 'start', genres: ['Drama'], favoritesOnly: false, budget: 'any' },
        'either'
      )
    ).toEqual({ mode: 'either', genres: ['Drama'], favoritesOnly: false, budget: 'any' })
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
    budget: 'any' as const,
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
    const o = {
      mode: 'either' as const,
      genres: ['Crime'],
      favoritesOnly: true,
      budget: 'any' as const,
    }
    expect(normalizePickerOptions(data, o, isFav)).toBe(o)
  })

  it('Favorites only narrows the chip pool and drops genres no favorite has', () => {
    expect(pickerChipPool(data, 'either', true, isFav).map((s) => s.tvId)).toEqual([2])
    expect(
      normalizePickerOptions(
        data,
        { mode: 'either', genres: ['Comedy', 'Drama'], favoritesOnly: true, budget: 'any' },
        isFav
      )
    ).toEqual({ mode: 'either', genres: ['Drama'], favoritesOnly: true, budget: 'any' })
  })

  it('Favorites only is dropped once no favorite is left (e.g. un-favorited in another tab)', () => {
    expect(
      normalizePickerOptions(
        data,
        { mode: 'either', genres: ['Comedy'], favoritesOnly: true, budget: 'any' },
        () => false
      )
    ).toEqual({ mode: 'either', genres: ['Comedy'], favoritesOnly: false, budget: 'any' })
  })
})

describe('time budget', () => {
  // 10 episodes, `watched` seen, `runtime` minutes each (null = unknown)
  const timed = (tvId: number, runtime: number | null, watched = 0) =>
    makeSeries({
      tvId,
      episodeRuntime: runtime,
      totalEpisodes: 10,
      episodesWatched: watched,
      voteAverage: 7,
    })

  it("'any' leaves every weight unchanged (and is the default)", () => {
    expect(DEFAULT_PICKER_OPTIONS.budget).toBe('any')
    for (const s of [timed(1, 25), timed(2, null), timed(3, 300, 9)]) {
      expect(budgetWeight(s, 'any')).toBe(1)
      expect(pickerWeight(s, 7, false, 'any')).toBe(pickerWeight(s, 7))
      expect(pickerWeight(s, 7, true, 'any')).toBe(pickerWeight(s, 7, true))
    }
  })

  it('fits > unknown runtime > too long', () => {
    const fit = budgetWeight(timed(1, 25), 30)
    const unknown = budgetWeight(timed(2, null), 30)
    const long = budgetWeight(timed(3, 60), 30)
    expect(fit).toBe(BUDGET_FIT_WEIGHT)
    expect(unknown).toBe(BUDGET_UNKNOWN_WEIGHT)
    expect(long).toBe(BUDGET_LONG_WEIGHT)
    expect(fit).toBeGreaterThan(unknown)
    expect(unknown).toBeGreaterThan(long)
    // An episode exactly as long as the budget fits
    expect(budgetWeight(timed(4, 60), 60)).toBe(BUDGET_FIT_WEIGHT)
  })

  it('a fitting show that can be finished within the budget weighs more', () => {
    const twoLeft = timed(1, 45, 8) // 90 min left
    const manyLeft = timed(2, 45, 0) // 450 min left
    expect(budgetWeight(twoLeft, 180)).toBe(BUDGET_FIT_WEIGHT * BUDGET_FINISH_WEIGHT)
    expect(budgetWeight(manyLeft, 180)).toBe(BUDGET_FIT_WEIGHT)
    expect(pickerWeight(twoLeft, 7, false, 180)).toBeGreaterThan(
      pickerWeight(manyLeft, 7, false, 180)
    )
  })

  it('no weight is ever 0', () => {
    for (const budget of PICKER_BUDGETS)
      for (const s of [timed(1, 25), timed(2, null), timed(3, 500), timed(4, 500, 9)])
        expect(pickerWeight(s, 7, false, budget)).toBeGreaterThan(0)
  })

  it('the weighted draw follows the budget (stub RNG on cumulative weights)', () => {
    const pool = [timed(1, 25), timed(2, 60)] // equal ratings: base weight 5 each → 20 and 1.25
    expect(pickWeighted(pool, 7, () => 19.9 / 21.25, null, undefined, 30)?.tvId).toBe(1)
    expect(pickWeighted(pool, 7, () => 20.1 / 21.25, null, undefined, 30)?.tvId).toBe(2)
  })

  it('normalizePickerOptions keeps the budget', () => {
    const o = { ...DEFAULT_PICKER_OPTIONS, budget: 60 as const }
    expect(normalizePickerOptions([timed(1, 25)], o)).toBe(o)
  })
})
