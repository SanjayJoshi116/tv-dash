import { describe, expect, it } from 'vitest'
import type { TvSeries } from '../types/series'
import { makeSeries } from './series.fixture'
import { topGenreByWatchTime } from './derive'
import {
  INSIGHT_MIN,
  buildInsights,
  completionGap,
  genreShareOfWatchTime,
  ratingByProgress,
  topDecadeByWatchTime,
} from './insights'

const many = (n: number, overrides: Partial<TvSeries>) =>
  Array.from({ length: n }, (_, i) => makeSeries({ tvId: i + 1, ...overrides }))

describe('genreShareOfWatchTime', () => {
  it('top genre by watch time, whole-number % of the total (multi-genre counts fully)', () => {
    const data = [
      makeSeries({ genres: ['Drama'], totalRuntimeWatched: 300 }),
      makeSeries({ genres: ['Drama', 'Crime'], totalRuntimeWatched: 100 }),
      makeSeries({ genres: ['Comedy'], totalRuntimeWatched: 200 }),
    ]
    expect(genreShareOfWatchTime(data)).toEqual({ genre: 'Drama', pct: 67 }) // 400 / 600
  })

  it('a tie → alphabetical, the same genre as the top-genre tile', () => {
    const data = [
      makeSeries({ genres: ['Drama'], totalRuntimeWatched: 6000 }),
      makeSeries({ genres: ['Comedy'], totalRuntimeWatched: 6000 }),
    ]
    expect(genreShareOfWatchTime(data)?.genre).toBe('Comedy')
    expect(genreShareOfWatchTime(data)?.genre).toBe(topGenreByWatchTime(data))
  })

  it('needs total watch time ≥ the minimum (just below → null, at it → shown)', () => {
    const below = INSIGHT_MIN.totalWatchMinutes - 1
    expect(genreShareOfWatchTime([makeSeries({ totalRuntimeWatched: below })])).toBeNull()
    expect(genreShareOfWatchTime([makeSeries({ totalRuntimeWatched: below + 1 })])).toEqual({
      genre: 'Drama',
      pct: 100,
    })
    expect(genreShareOfWatchTime([makeSeries({ totalRuntimeWatched: 0 })])).toBeNull()
  })
})

describe('completionGap', () => {
  const genre = (g: string, n: number, watched: number) =>
    many(n, { genres: [g], totalEpisodes: 10, episodesWatched: watched })

  it('highest vs lowest genre completion, each with enough shows', () => {
    const data = [...genre('Crime', 5, 8), ...genre('Comedy', 5, 4), ...genre('Drama', 5, 6)]
    expect(completionGap(data)).toEqual({
      kind: 'completionGap',
      high: { genre: 'Crime', pct: 80 },
      low: { genre: 'Comedy', pct: 40 },
    })
  })

  it('genres below the show minimum are ignored', () => {
    const data = [...genre('Crime', 5, 8), ...genre('Comedy', INSIGHT_MIN.genreShows - 1, 0)]
    expect(completionGap(data)).toBeNull() // only one genre qualifies
  })

  it('a gap under 15 points is omitted, 15 is shown', () => {
    expect(
      completionGap([
        ...genre('Crime', 5, 8),
        ...many(5, { genres: ['Comedy'], totalEpisodes: 100, episodesWatched: 66 }),
      ])
    ).toBeNull() // 80 vs 66
    expect(
      completionGap([
        ...genre('Crime', 5, 8),
        ...many(5, { genres: ['Comedy'], totalEpisodes: 100, episodesWatched: 65 }),
      ])?.low.pct
    ).toBe(65)
  })
})

describe('ratingByProgress', () => {
  const completed = (n: number, v: number) =>
    many(n, { episodesWatched: 10, totalEpisodes: 10, voteAverage: v })
  const notStarted = (n: number, v: number) =>
    many(n, { episodesWatched: 0, totalEpisodes: 10, voteAverage: v })

  it('average rating of completed vs not-started shows', () => {
    expect(
      ratingByProgress([
        ...completed(5, 8),
        ...notStarted(5, 7),
        ...many(3, { episodesWatched: 4, totalEpisodes: 10, voteAverage: 1 }),
      ])
    ).toEqual({ completed: 8, notStarted: 7 })
  })

  it('each group needs enough rated shows (unrated ones do not count)', () => {
    const below = INSIGHT_MIN.ratedPerGroup - 1
    expect(ratingByProgress([...completed(below, 8), ...notStarted(5, 7)])).toBeNull()
    expect(
      ratingByProgress([
        ...completed(5, 8),
        ...notStarted(below, 7),
        ...many(1, { episodesWatched: 0, voteAverage: null }),
      ])
    ).toBeNull()
  })
})

describe('topDecadeByWatchTime', () => {
  it('decade with the most watch time, with its years', () => {
    const data = [
      makeSeries({ firstAirYear: 1995, totalRuntimeWatched: 600 }),
      makeSeries({ firstAirYear: 2005, totalRuntimeWatched: 120 }),
    ]
    expect(topDecadeByWatchTime(data)).toEqual({ decade: '1990s', from: 1990, to: 1999, hours: 10 })
  })

  it('no watch time → null', () => {
    expect(topDecadeByWatchTime([makeSeries({ totalRuntimeWatched: 0 })])).toBeNull()
  })
})

describe('buildInsights', () => {
  it('empty data → []', () => {
    expect(buildInsights([])).toEqual([])
  })

  it('fixed order, only the ones that meet their minimum', () => {
    const data = [
      ...many(5, {
        genres: ['Crime'],
        episodesWatched: 10,
        totalEpisodes: 10,
        voteAverage: 8,
        firstAirYear: 1995,
        totalRuntimeWatched: 600,
      }),
      ...many(5, {
        genres: ['Comedy'],
        episodesWatched: 0,
        totalEpisodes: 10,
        voteAverage: 7,
        firstAirYear: 2005,
        totalRuntimeWatched: 0,
      }),
    ]
    expect(buildInsights(data).map((i) => i.kind)).toEqual([
      'genreShare',
      'completionGap',
      'ratingByProgress',
      'topDecade',
    ])
    expect(buildInsights(many(2, { totalRuntimeWatched: 0 }))).toEqual([])
  })
})
