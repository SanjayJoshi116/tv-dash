import type { Bucket, TvData } from '../types/series'
import { LOCALE } from './format'

// One pass over the rows for the library-wide totals and count maps (v0.4.117). Dashboard, StatsBar
// and ChartsSection used to make ~20 separate passes; derive.ts's totals / distributions now read
// this instead (same signatures, same results). Cached per data array — arrays are never mutated,
// an unchanged refresh keeps the same array, and a Statistics scope is one filtered array per scope.

export interface Summary {
  // Sums, added in row order (so floating-point results equal a reduce over the rows)
  minutesWatched: number
  episodesWatched: number
  totalEpisodes: number
  ratingSum: number
  ratingCount: number // shows with a known rating
  runtimeSum: number
  runtimeCount: number // shows with a known episode runtime
  // Shows per key — a show counts once per distinct key; unknown / blank keys aren't counted
  genres: ReadonlyMap<string, number>
  statuses: ReadonlyMap<string, number>
  networks: ReadonlyMap<string, number>
  languages: ReadonlyMap<string, number>
  ageRatings: ReadonlyMap<string, number>
  actors: ReadonlyMap<string, number>
  creators: ReadonlyMap<string, number>
  // Watch minutes per genre (v0.4.123), shows with minutes > 0, a show once per distinct genre — the
  // one source of "top genre by watch time" (StatsBar tile and genre-share insight agree, ties by name)
  genreMinutes: ReadonlyMap<string, number>
}

export const byName = new Intl.Collator(LOCALE).compare

/** A count map → rows, most first, ties by name (pinned-locale collator); optional `n` = top n. */
export function rank(counts: ReadonlyMap<string, number>, n?: number): Bucket<string>[] {
  const ranked = Array.from(counts)
    .sort((a, b) => b[1] - a[1] || byName(a[0], b[0]))
    .map(([key, value]) => ({ key, value }))
  return n == null ? ranked : ranked.slice(0, n)
}

const bump = (m: Map<string, number>, key: string) => m.set(key, (m.get(key) ?? 0) + 1)
// A list field counts each distinct value once per show (parseSeriesCsv dedupes already; this keeps
// the guarantee for rows built elsewhere)
const bumpEach = (m: Map<string, number>, keys: readonly string[]) => {
  for (const key of new Set(keys)) bump(m, key)
}

const addEach = (m: Map<string, number>, keys: readonly string[], w: number) => {
  for (const key of new Set(keys)) m.set(key, (m.get(key) ?? 0) + w)
}

const cache = new WeakMap<TvData, Summary>()

export function summarize(data: TvData): Summary {
  const cached = cache.get(data)
  if (cached) return cached
  const genres = new Map<string, number>()
  const statuses = new Map<string, number>()
  const networks = new Map<string, number>()
  const languages = new Map<string, number>()
  const ageRatings = new Map<string, number>()
  const actors = new Map<string, number>()
  const creators = new Map<string, number>()
  const genreMinutes = new Map<string, number>()
  let minutesWatched = 0
  let episodesWatched = 0
  let totalEpisodes = 0
  let ratingSum = 0
  let ratingCount = 0
  let runtimeSum = 0
  let runtimeCount = 0
  for (const s of data) {
    minutesWatched += s.totalRuntimeWatched
    episodesWatched += s.episodesWatched
    totalEpisodes += s.totalEpisodes
    if (s.voteAverage != null) {
      ratingSum += s.voteAverage
      ratingCount++
    }
    if (s.episodeRuntime != null) {
      runtimeSum += s.episodeRuntime
      runtimeCount++
    }
    bumpEach(genres, s.genres)
    if (s.status) bump(statuses, s.status)
    bumpEach(networks, s.networks)
    if (s.language != null) bump(languages, s.language)
    if (s.ageRating != null) bump(ageRatings, s.ageRating)
    bumpEach(actors, s.actors)
    bumpEach(creators, s.creators)
    if (s.totalRuntimeWatched > 0) addEach(genreMinutes, s.genres, s.totalRuntimeWatched)
  }
  const summary: Summary = {
    minutesWatched,
    episodesWatched,
    totalEpisodes,
    ratingSum,
    ratingCount,
    runtimeSum,
    runtimeCount,
    genres,
    statuses,
    networks,
    languages,
    ageRatings,
    actors,
    creators,
    genreMinutes,
  }
  cache.set(data, summary)
  return summary
}
