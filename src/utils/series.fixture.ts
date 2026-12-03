import type { TvSeries } from '../types/series'

// A complete TvSeries for unit tests — override only the fields a test is about
export function makeSeries(overrides: Partial<TvSeries> = {}): TvSeries {
  return {
    tvId: 1,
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
    lastEpisodeAirDate: '2021-01-01',
    popularity: 100,
    voteCount: 500,
    voteAverage: 7.5,
    actors: ['Actor A'],
    keywords: [],
    firstAirDate: '2020-01-01',
    overview: '',
    tagline: '',
    posterUrl: '',
    ageRating: 'TV-14',
    seasonsWatched: [1],
    episodesWatched: 10,
    totalRuntimeWatched: 450,
    ...overrides,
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
