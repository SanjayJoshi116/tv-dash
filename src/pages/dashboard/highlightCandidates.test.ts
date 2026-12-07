import { describe, it, expect } from 'vitest'
import { HIGHLIGHT_CANDIDATES, chooseHighlights, type HighlightId } from './highlightCandidates'
import { makeSeries } from '../../utils/series.fixture'
import type { TvData } from '../../types/series'

const pick = (id: HighlightId, data: TvData) => {
  const c = HIGHLIGHT_CANDIDATES.find((x) => x.id === id)
  if (!c) throw new Error(id)
  return c.pick(data)?.name
}

const ids = (data: TvData, day: string) => chooseHighlights(data, day).map((h) => h.id)

const days = (from: number, n: number) =>
  Array.from({ length: n }, (_, i) => `2026-12-${String(from + i).padStart(2, '0')}`)

// The shape of e2e TEST_CSV (the fields the picks read): Newbie is both Most Watched and Newest
const TEST_SHAPE: TvData = [
  makeSeries({
    tvId: 1,
    name: 'Alpha',
    voteAverage: 8.5,
    voteCount: 100,
    popularity: 12.5,
    totalEpisodes: 30,
    totalRuntimeWatched: 450,
    firstAirYear: 2015,
  }),
  makeSeries({
    tvId: 2,
    name: 'Unknowny',
    voteAverage: null,
    voteCount: 100,
    popularity: 12.5,
    episodeRuntime: null,
    totalEpisodes: 30,
    totalRuntimeWatched: 0,
    firstAirYear: null,
  }),
  makeSeries({
    tvId: 6,
    name: 'Finished',
    voteAverage: 7.2,
    voteCount: 100,
    popularity: 12.5,
    totalEpisodes: 30,
    totalRuntimeWatched: 450,
    firstAirYear: 2010,
  }),
  makeSeries({
    tvId: 3,
    name: 'Fraction',
    voteAverage: 7,
    voteCount: 100,
    popularity: 12.5,
    episodeRuntime: null,
    totalEpisodes: 10,
    totalRuntimeWatched: 450,
    firstAirYear: 2020,
  }),
  makeSeries({
    tvId: 4,
    name: 'Huge',
    voteAverage: 9.1,
    voteCount: 100,
    popularity: 12.5,
    totalEpisodes: 30,
    totalRuntimeWatched: 0,
    firstAirYear: 2022,
  }),
  makeSeries({
    tvId: 5,
    name: 'Newbie',
    voteAverage: 6,
    voteCount: 100,
    popularity: 12.5,
    episodeRuntime: 30,
    totalEpisodes: 40,
    totalRuntimeWatched: 3000,
    firstAirYear: 2024,
  }),
]

// Six candidates, six different shows
const DISTINCT: TvData = [
  makeSeries({
    tvId: 1,
    name: 'Watched',
    totalRuntimeWatched: 9000,
    voteAverage: 6,
    firstAirYear: 2001,
    totalEpisodes: 10,
    episodeRuntime: 20,
  }),
  makeSeries({
    tvId: 2,
    name: 'Rated',
    totalRuntimeWatched: 10,
    voteAverage: 9.5,
    voteCount: 20,
    firstAirYear: 2002,
    totalEpisodes: 10,
    episodeRuntime: 20,
  }),
  makeSeries({
    tvId: 3,
    name: 'New',
    totalRuntimeWatched: 10,
    voteAverage: 6,
    firstAirYear: 2025,
    totalEpisodes: 10,
    episodeRuntime: 20,
  }),
  makeSeries({
    tvId: 4,
    name: 'Long',
    totalRuntimeWatched: 10,
    voteAverage: 6,
    firstAirYear: 2003,
    totalEpisodes: 50,
    episodeRuntime: 60,
  }),
  makeSeries({
    tvId: 5,
    name: 'Many',
    totalRuntimeWatched: 10,
    voteAverage: 6,
    firstAirYear: 2004,
    totalEpisodes: 200,
    episodeRuntime: 10,
  }),
  makeSeries({
    tvId: 6,
    name: 'Gem',
    totalRuntimeWatched: 10,
    voteAverage: 8.4,
    voteCount: 80,
    popularity: 1,
    firstAirYear: 2005,
    totalEpisodes: 10,
    episodeRuntime: 20,
  }),
]

describe('HIGHLIGHT_CANDIDATES picks', () => {
  it('each candidate on the TEST_CSV shape (ties: first in row order)', () => {
    expect(pick('mostWatched', TEST_SHAPE)).toBe('Newbie')
    expect(pick('topRated', TEST_SHAPE)).toBe('Huge')
    expect(pick('newest', TEST_SHAPE)).toBe('Newbie')
    expect(pick('longest', TEST_SHAPE)).toBe('Alpha')
    expect(pick('mostEpisodes', TEST_SHAPE)).toBe('Newbie')
    expect(pick('hiddenGem', TEST_SHAPE)).toBe('Alpha')
  })

  it('each candidate names its own show', () => {
    expect(HIGHLIGHT_CANDIDATES.map((c) => c.pick(DISTINCT)?.name)).toEqual([
      'Watched',
      'Rated',
      'New',
      'Long',
      'Many',
      'Gem',
    ])
  })

  it('Most Watched needs some watch time', () => {
    expect(pick('mostWatched', [makeSeries({ totalRuntimeWatched: 0 })])).toBeUndefined()
  })

  it('Newest Release skips Planned / Pilot', () => {
    const data = [
      makeSeries({ tvId: 1, name: 'Aired', firstAirYear: 2020 }),
      makeSeries({ tvId: 2, name: 'Planned', firstAirYear: 2030, status: 'Planned' }),
      makeSeries({ tvId: 3, name: 'Pilot', firstAirYear: 2029, status: 'Pilot' }),
    ]
    expect(pick('newest', data)).toBe('Aired')
  })

  it('Longest needs a runtime and a known total', () => {
    expect(
      pick('longest', [
        makeSeries({ tvId: 1, episodeRuntime: null, totalEpisodes: 500 }),
        makeSeries({ tvId: 2, episodeRuntime: 60, totalEpisodes: 0 }),
      ])
    ).toBeUndefined()
  })

  it('Most Episodes needs a known total', () => {
    expect(pick('mostEpisodes', [makeSeries({ totalEpisodes: 0 })])).toBeUndefined()
  })

  it('Hidden Gem: rated ≥ 8 with ≥ 50 votes, least popular', () => {
    expect(pick('hiddenGem', [makeSeries({ voteAverage: 9, voteCount: 12 })])).toBeUndefined()
    expect(pick('hiddenGem', [makeSeries({ voteAverage: 7.9, voteCount: 999 })])).toBeUndefined()
    const data = [
      makeSeries({ tvId: 1, name: 'Popular', voteAverage: 9, voteCount: 50, popularity: 90 }),
      makeSeries({ tvId: 2, name: 'Quiet', voteAverage: 8, voteCount: 60, popularity: 3 }),
    ]
    expect(pick('hiddenGem', data)).toBe('Quiet')
  })
})

describe('chooseHighlights', () => {
  it('three, in table order; the same day gives the same result', () => {
    for (const day of days(1, 7)) {
      const a = chooseHighlights(DISTINCT, day)
      expect(a).toHaveLength(3)
      expect(a).toEqual(chooseHighlights(DISTINCT, day))
      const order = a.map((h) => HIGHLIGHT_CANDIDATES.findIndex((c) => c.id === h.id))
      expect(order).toEqual(order.toSorted((x, y) => x - y))
    }
  })

  it('over 7 consecutive days more than three candidates appear', () => {
    const seen = new Set(days(1, 7).flatMap((d) => ids(DISTINCT, d)))
    expect(seen.size).toBeGreaterThan(3)
  })

  it('a candidate with no show only fills in', () => {
    const noWatch = DISTINCT.map((s) => ({ ...s, totalRuntimeWatched: 0 }))
    for (const day of days(1, 28)) expect(ids(noWatch, day)).not.toContain('mostWatched')
    const one = chooseHighlights(
      [makeSeries({ totalEpisodes: 0, episodeRuntime: null })],
      '2026-12-01'
    )
    expect(one).toHaveLength(3)
    expect(one.filter((h) => h.series).length).toBeGreaterThan(0)
  })

  // One show, rated below 8: five candidates pick it, Hidden Gem none — never a "No data" card
  it('fills with a repeated show before a candidate without one', () => {
    const data = [makeSeries({ voteAverage: 7, totalRuntimeWatched: 100, firstAirYear: 2020 })]
    expect(pick('hiddenGem', data)).toBeUndefined()
    for (const day of days(1, 28)) {
      const chosen = chooseHighlights(data, day)
      expect(chosen).toHaveLength(3)
      expect(chosen.every((h) => h.series)).toBe(true)
    }
  })

  it('three different shows when possible', () => {
    for (const day of days(1, 28)) {
      const shows = chooseHighlights(TEST_SHAPE, day).map((h) => h.series?.name)
      expect(new Set(shows).size).toBe(3)
    }
  })

  // The days e2e dashboard.spec pins its clock to
  it('pinned e2e days on the TEST_CSV shape', () => {
    expect(ids(TEST_SHAPE, '2026-12-02')).toEqual(['mostWatched', 'topRated', 'longest'])
    expect(ids(TEST_SHAPE, '2026-12-01')).toEqual(['topRated', 'newest', 'longest'])
  })
})
