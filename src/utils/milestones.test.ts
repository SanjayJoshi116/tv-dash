import { describe, expect, it } from 'vitest'
import type { TvSeries, TvData } from '../types/series'
import { makeSeries } from './series.fixture'
import {
  EXPLORED_GENRE_MIN_SHOWS,
  MILESTONE_TRACKS,
  exploredGenres,
  formatMilestone,
  hoursWatchedFloor,
  milestonePercent,
  milestoneProgress,
  type MilestoneTrackId,
} from './milestones'

const many = (n: number, overrides: Partial<TvSeries> = {}) =>
  Array.from({ length: n }, (_, i) => makeSeries({ tvId: i + 1, ...overrides }))

const track = (data: TvData, id: MilestoneTrackId) => {
  const t = milestoneProgress(data).find((p) => p.track.id === id)
  if (!t) throw new Error(`no track ${id}`)
  return { value: t.value, earned: t.earned, next: t.next }
}

// Not started, no watch time — only the shows track moves
const idle = { episodesWatched: 0, totalRuntimeWatched: 0 }

describe('milestoneProgress', () => {
  it('below the first threshold: nothing earned, next = first', () => {
    expect(track(many(9, idle), 'shows')).toEqual({ value: 9, earned: null, next: 10 })
  })

  it('exactly at a threshold earns it', () => {
    expect(track(many(10, idle), 'shows')).toEqual({ value: 10, earned: 10, next: 25 })
  })

  it('between thresholds: highest earned + the next one (30 shows → 25, next 50)', () => {
    expect(track(many(30, idle), 'shows')).toEqual({ value: 30, earned: 25, next: 50 })
  })

  it('above the last threshold: every milestone earned, no next', () => {
    expect(track(many(501, idle), 'shows')).toEqual({ value: 501, earned: 500, next: null })
  })

  it('empty library: every track at 0 with its first threshold next', () => {
    for (const p of milestoneProgress([])) {
      expect(p).toMatchObject({ value: 0, earned: null, next: p.track.thresholds[0] })
    }
  })

  it('hours: 742 h → 500 earned, next 1,000, 74%', () => {
    expect(track([makeSeries({ totalRuntimeWatched: 742 * 60 })], 'hours')).toEqual({
      value: 742,
      earned: 500,
      next: 1000,
    })
    expect(milestonePercent(742, 1000)).toBe(74)
  })

  it('hours are floored: 999.9 h is not the 1,000-hours badge', () => {
    const data = [makeSeries({ totalRuntimeWatched: 999.9 * 60 })]
    expect(hoursWatchedFloor(data)).toBe(999)
    expect(track(data, 'hours')).toEqual({ value: 999, earned: 500, next: 1000 })
  })

  it('completed: none → "0 / 1"; counts progressOf completed only', () => {
    expect(track([makeSeries({ episodesWatched: 3, totalEpisodes: 10 })], 'completed')).toEqual({
      value: 0,
      earned: null,
      next: 1,
    })
    const data = [
      makeSeries({ tvId: 1, episodesWatched: 10, totalEpisodes: 10 }),
      makeSeries({ tvId: 2, episodesWatched: 12, totalEpisodes: 10 }), // over-watched still completed
      makeSeries({ tvId: 3, episodesWatched: 0, totalEpisodes: 0 }), // nothing watched → not started
    ]
    expect(track(data, 'completed')).toEqual({ value: 2, earned: 1, next: 5 })
  })

  it('episodes: sum of episodes watched', () => {
    expect(track(many(5, { episodesWatched: 100 }), 'episodes')).toEqual({
      value: 500,
      earned: 500,
      next: 1000,
    })
  })

  it('tracks come in table order', () => {
    expect(milestoneProgress([]).map((p) => p.track.id)).toEqual(MILESTONE_TRACKS.map((t) => t.id))
  })
})

describe('exploredGenres', () => {
  const done = { episodesWatched: 10, totalEpisodes: 10 }

  it(`needs at least ${EXPLORED_GENRE_MIN_SHOWS} shows, all completed`, () => {
    expect(
      exploredGenres(many(EXPLORED_GENRE_MIN_SHOWS - 1, { genres: ['Documentary'], ...done }))
    ).toBe(0)
    expect(
      exploredGenres(many(EXPLORED_GENRE_MIN_SHOWS, { genres: ['Documentary'], ...done }))
    ).toBe(1)
  })

  it('one unfinished show keeps the genre unexplored', () => {
    const data = [
      ...many(5, { genres: ['Documentary'], ...done }),
      makeSeries({ tvId: 99, genres: ['Documentary'], episodesWatched: 9, totalEpisodes: 10 }),
    ]
    expect(exploredGenres(data)).toBe(0)
  })

  it('prototype-like genre names are plain keys (a Map)', () => {
    const data = many(EXPLORED_GENRE_MIN_SHOWS, {
      genres: ['constructor', '__proto__', 'toString'],
      ...done,
    })
    expect(exploredGenres(data)).toBe(3)
    expect(
      exploredGenres([
        ...data,
        makeSeries({ tvId: 99, genres: ['__proto__'], episodesWatched: 0, totalEpisodes: 10 }),
      ])
    ).toBe(2)
  })

  it('all 6 Documentary shows completed → one explored genre', () => {
    expect(track(many(6, { genres: ['Documentary'], ...done }), 'genres')).toEqual({
      value: 1,
      earned: 1,
      next: 3,
    })
  })

  it('a multi-genre show counts for each of its genres', () => {
    expect(exploredGenres(many(5, { genres: ['Crime', 'Drama'], ...done }))).toBe(2)
  })

  it('inherited-key genre names are plain genres', () => {
    expect(
      exploredGenres(many(5, { genres: ['constructor', 'toString', '__proto__'], ...done }))
    ).toBe(3)
    expect(exploredGenres(many(4, { genres: ['constructor'], ...done }))).toBe(0)
  })
})

describe('formatMilestone', () => {
  it('thousands separator + singular / plural unit', () => {
    expect(formatMilestone(1000, ['hour', 'hours'])).toBe('1,000 hours')
    expect(formatMilestone(1, ['genre explored', 'genres explored'])).toBe('1 genre explored')
    expect(formatMilestone(0, ['genre explored', 'genres explored'])).toBe('0 genres explored')
  })
})

describe('milestonePercent', () => {
  it('floors and clamps to 0–100', () => {
    expect(milestonePercent(999, 1000)).toBe(99)
    expect(milestonePercent(0, 10)).toBe(0)
    expect(milestonePercent(20, 10)).toBe(100)
  })
})
