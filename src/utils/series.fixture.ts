import type { IsoDate, TvId, TvSeries } from '../types/series'

// A test TV ID (app code gets one only from the parser or parseTvId)
export const tvId = (n: number): TvId => n as TvId

// A YYYY-MM-DD test date (the parser is the only app code that makes an IsoDate)
export const isoDate = (s: string): IsoDate => s as IsoDate

// A complete TvSeries for unit tests — override only the fields a test is about (`tvId` as a plain
// number: it's branded here)
export function makeSeries(overrides: Partial<Omit<TvSeries, 'tvId'>> & { tvId?: number } = {}): TvSeries {
  return {
    name: 'Test Show',
    language: 'en',
    seasons: 1,
    episodeRuntime: 45,
    firstAirYear: 2020,
    genres: ['Drama'],
    creators: ['Creator A'],
    networks: ['Netflix'],
    status: 'Ended',
    totalEpisodes: 10,
    lastEpisodeAirDate: isoDate('2021-01-01'),
    popularity: 100,
    voteCount: 500,
    voteAverage: 7.5,
    actors: ['Actor A'],
    keywords: [],
    firstAirDate: isoDate('2020-01-01'),
    overview: null,
    tagline: null,
    posterUrl: null,
    ageRating: 'TV-14',
    seasonsWatched: [1],
    episodesWatched: 10,
    totalRuntimeWatched: 450,
    ...overrides,
    tvId: tvId(overrides.tvId ?? 1),
  }
}

// A deterministic random source for generated test libraries (xorshift32): `rnd()` in [0, 1),
// `pick(pool)`, and `some(pool)` = 0–3 picks
export function seededRandom(seed = 2463534242) {
  let x = seed
  const rnd = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296 }
  const pick = <T,>(pool: readonly T[]): T => pool[Math.floor(rnd() * pool.length)]
  const some = <T,>(pool: readonly T[]): T[] => Array.from({ length: Math.floor(rnd() * 4) }, () => pick(pool))
  return { rnd, pick, some }
}
