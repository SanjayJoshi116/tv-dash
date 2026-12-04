import { describe, expect, it } from 'vitest'
import type { Bucket, TvSeries, TvData } from '../types/series'
import { makeSeries, seededRandom } from './series.fixture'
import { rank, summarize } from './summary'
import {
  ageRatingDistribution,
  avgEpisodeRuntime,
  avgRating,
  completionRate,
  genreDistribution,
  languageDistribution,
  networkDistribution,
  showsByYear,
  statusDistribution,
  sumMinutesWatched,
  topActors,
  topCreators,
  topGenreByWatchTime,
  totalEpisodesWatched,
  uniqueNetworks,
  watchTimeByDecade,
  watchTimeByYear,
} from './derive'
import { genreShareOfWatchTime } from './insights'
import { LOCALE } from './format'

// The pre-0.4.117 implementations (one pass each), kept as the reference: every delegated derive.ts
// function must return exactly what these return (row shapes updated to Bucket, v0.4.160)
const byName = new Intl.Collator(LOCALE).compare
function refCountBy(
  data: TvData,
  keys: (s: TvSeries) => string | null | readonly string[],
  n?: number
): Bucket<string>[] {
  const counts = new Map<string, number>()
  for (const s of data) {
    const k = keys(s)
    if (k == null) continue
    for (const key of typeof k === 'string' ? [k] : new Set(k))
      counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const ranked = [...counts]
    .sort((a, b) => b[1] - a[1] || byName(a[0], b[0]))
    .map(([key, value]) => ({ key, value }))
  return n == null ? ranked : ranked.slice(0, n)
}
const REF = {
  sumMinutesWatched: (d: TvData) => d.reduce((sum, s) => sum + s.totalRuntimeWatched, 0),
  totalEpisodesWatched: (d: TvData) => d.reduce((sum, s) => sum + s.episodesWatched, 0),
  completionRate: (d: TvData) => {
    const total = d.reduce((sum, s) => sum + s.totalEpisodes, 0)
    return total ? Math.round((REF.totalEpisodesWatched(d) / total) * 100) : 0
  },
  avgRating: (d: TvData) => {
    const r = d.flatMap((s) => (s.voteAverage != null ? [s.voteAverage] : []))
    return r.length ? r.reduce((sum, v) => sum + v, 0) / r.length : null
  },
  avgEpisodeRuntime: (d: TvData) => {
    const k = d.flatMap((s) => (s.episodeRuntime != null ? [s.episodeRuntime] : []))
    return k.length ? Math.round(k.reduce((a, b) => a + b, 0) / k.length) : null
  },
  genreDistribution: (d: TvData) => refCountBy(d, (s) => s.genres),
  statusDistribution: (d: TvData) => refCountBy(d, (s) => s.status || null),
  networkDistribution: (d: TvData) => refCountBy(d, (s) => s.networks, 10),
  ageRatingDistribution: (d: TvData) => refCountBy(d, (s) => s.ageRating),
  topActors: (d: TvData) => refCountBy(d, (s) => s.actors, 10),
  topCreators: (d: TvData) => refCountBy(d, (s) => s.creators, 10),
  uniqueNetworks: (d: TvData) => refCountBy(d, (s) => s.networks).map((r) => r.key),
  languageCodes: (d: TvData) => refCountBy(d, (s) => s.language),
  // v0.4.123: watch minutes per genre, ties by name (pre-0.4.123 the tile kept first-seen order on a tie)
  genreMinutes: (d: TvData) => {
    const m = new Map<string, number>()
    for (const s of d)
      if (s.totalRuntimeWatched > 0)
        new Set(s.genres).forEach((g) => m.set(g, (m.get(g) ?? 0) + s.totalRuntimeWatched))
    return [...m]
      .sort((a, b) => b[1] - a[1] || byName(a[0], b[0]))
      .map(([key, value]) => ({ key, value }))
  },
  showsByYear: (d: TvData) => {
    const c: Record<number, number> = {}
    d.forEach((s) => {
      if (s.firstAirYear != null) c[s.firstAirYear] = (c[s.firstAirYear] || 0) + 1
    })
    return Object.entries(c)
      .map(([year, count]) => ({ key: Number(year), value: count }))
      .sort((a, b) => a.key - b.key)
  },
  watchTimeByYear: (d: TvData) => {
    const t: Record<number, number> = {}
    d.forEach((s) => {
      if (s.firstAirYear != null && s.totalRuntimeWatched > 0)
        t[s.firstAirYear] = (t[s.firstAirYear] || 0) + s.totalRuntimeWatched
    })
    return Object.entries(t)
      .map(([year, mins]) => ({ key: Number(year), value: Math.round(mins / 60) }))
      .sort((a, b) => a.key - b.key)
  },
  watchTimeByDecade: (d: TvData) => {
    const t: Record<number, number> = {}
    d.forEach((s) => {
      if (s.firstAirYear != null && s.totalRuntimeWatched > 0) {
        const dec = Math.floor(s.firstAirYear / 10) * 10
        t[dec] = (t[dec] || 0) + s.totalRuntimeWatched
      }
    })
    return Object.entries(t)
      .map(([dec, mins]) => ({
        key: `${dec}s`,
        value: Math.round(mins / 60),
        from: Number(dec),
        to: Number(dec) + 9,
      }))
      .sort((a, b) => a.from - b.from)
  },
}

// Hand-picked edge cases: unknowns, blanks, repeated list values, fractional sums, ties
const FIXTURE: TvData = [
  makeSeries({
    tvId: 1,
    genres: ['Drama', 'Crime'],
    status: 'Ended',
    networks: ['AMC'],
    language: 'en',
    ageRating: 'TV-MA',
    actors: ['A', 'B'],
    creators: ['C'],
    voteAverage: 9.5,
    episodeRuntime: 47,
    totalRuntimeWatched: 0.1,
  }),
  makeSeries({
    tvId: 2,
    genres: ['Drama', 'Drama'],
    status: '',
    networks: [],
    language: null,
    ageRating: null,
    actors: ['B', 'B'],
    creators: [],
    voteAverage: null,
    episodeRuntime: null,
    totalRuntimeWatched: 0.2,
    totalEpisodes: 0,
  }),
  makeSeries({
    tvId: 3,
    genres: ['Comedy'],
    status: 'Returning Series',
    networks: ['HBO', 'AMC'],
    language: 'ja',
    ageRating: 'TV-14',
    actors: ['constructor'],
    creators: ['__proto__'],
    voteAverage: 7.25,
    episodeRuntime: 22,
    totalRuntimeWatched: 0.3,
  }),
  makeSeries({
    tvId: 4,
    genres: [],
    status: 'Ended',
    networks: ['hbo'],
    language: 'zh',
    ageRating: 'TV-14',
    actors: [],
    creators: ['C'],
    voteAverage: 0.1,
    episodeRuntime: 61,
    totalEpisodes: 5,
    episodesWatched: 7,
  }),
]

// Deterministic 2k-row library (xorshift), values drawn from small pools so counts tie and collide
function generated(n: number): TvData {
  const { rnd, pick, some } = seededRandom()
  const GENRES = ['Drama', 'Crime', 'Comedy', 'Sci-Fi & Fantasy', 'Animation', 'Éclair']
  const PEOPLE = ['Ann', 'Bob', 'Cleo', 'Dev', 'Émile', 'Zoë', 'ann']
  return Array.from({ length: n }, (_, i) =>
    makeSeries({
      tvId: i + 1,
      genres: some(GENRES),
      networks: some(['HBO', 'AMC', 'BBC', 'Netflix']),
      actors: some(PEOPLE),
      creators: some(PEOPLE),
      status: pick(['Ended', 'Returning Series', 'Canceled', '']),
      language: pick(['en', 'ja', 'ko', 'es', null]),
      ageRating: pick(['TV-MA', 'TV-14', 'TV-PG', null]),
      voteAverage: rnd() < 0.1 ? null : Math.round(rnd() * 1000) / 100,
      episodeRuntime: rnd() < 0.1 ? null : 20 + Math.floor(rnd() * 50),
      totalEpisodes: Math.floor(rnd() * 100),
      episodesWatched: Math.floor(rnd() * 100),
      totalRuntimeWatched: Math.round(rnd() * 100000) / 7,
      firstAirYear: rnd() < 0.1 ? null : 1960 + Math.floor(rnd() * 65),
    })
  )
}

describe('summarize — delegated derive functions equal the reference implementations', () => {
  for (const [label, data] of [
    ['fixture', FIXTURE],
    ['generated 2k', generated(2000)],
    ['empty', []],
  ] as const) {
    it(label, () => {
      const d = data as TvData
      expect(sumMinutesWatched(d)).toBe(REF.sumMinutesWatched(d))
      expect(totalEpisodesWatched(d)).toBe(REF.totalEpisodesWatched(d))
      expect(completionRate(d)).toBe(REF.completionRate(d))
      expect(avgRating(d)).toBe(REF.avgRating(d))
      expect(avgEpisodeRuntime(d)).toBe(REF.avgEpisodeRuntime(d))
      expect(genreDistribution(d)).toEqual(REF.genreDistribution(d))
      expect(statusDistribution(d)).toEqual(REF.statusDistribution(d))
      expect(networkDistribution(d)).toEqual(REF.networkDistribution(d))
      expect(ageRatingDistribution(d)).toEqual(REF.ageRatingDistribution(d))
      expect(topActors(d)).toEqual(REF.topActors(d))
      expect(topCreators(d)).toEqual(REF.topCreators(d))
      expect(uniqueNetworks(d)).toEqual(REF.uniqueNetworks(d))
      expect(
        languageDistribution(d, 100)
          .map((r) => r.code)
          .sort()
      ).toEqual(
        REF.languageCodes(d)
          .map((r) => r.key)
          .sort()
      )
      expect(rank(summarize(d).languages)).toEqual(REF.languageCodes(d))
      expect(rank(summarize(d).genreMinutes)).toEqual(REF.genreMinutes(d))
      expect(topGenreByWatchTime(d)).toBe(REF.genreMinutes(d)[0]?.key ?? '–')
      const share = genreShareOfWatchTime(d)
      if (share) expect(share.genre).toBe(topGenreByWatchTime(d)) // tile and insight always agree
      expect(showsByYear(d)).toEqual(REF.showsByYear(d))
      expect(watchTimeByYear(d)).toEqual(REF.watchTimeByYear(d))
      expect(watchTimeByDecade(d)).toEqual(REF.watchTimeByDecade(d))
    })
  }
})

describe('summarize cache', () => {
  it('the same array → the same summary object', () => {
    const d = generated(10)
    expect(summarize(d)).toBe(summarize(d))
  })

  it('a new array (even with the same rows) → a new summary', () => {
    const d = generated(10)
    expect(summarize([...d])).not.toBe(summarize(d))
    expect(summarize([...d])).toEqual(summarize(d))
  })
})

describe('rank', () => {
  it('most first, ties by name, optional top n', () => {
    const m = new Map([
      ['b', 2],
      ['a', 2],
      ['c', 3],
      ['d', 1],
    ])
    expect(rank(m)).toEqual([
      { key: 'c', value: 3 },
      { key: 'a', value: 2 },
      { key: 'b', value: 2 },
      { key: 'd', value: 1 },
    ])
    expect(rank(m, 2).map((r) => r.key)).toEqual(['c', 'a'])
  })
})
