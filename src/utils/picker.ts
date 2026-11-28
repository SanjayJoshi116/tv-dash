import type { TvSeries } from '../types/series'
import { avgRating, rankedValues } from './derive'
import { progressOf } from './showFilters'

// "What should I watch?" — pure: candidate pool, weights, one weighted draw (RNG injected).

// continue = in progress, start = not started; completed shows are never candidates
export type PickerMode = 'either' | 'continue' | 'start'

export interface PickerOptions {
  mode: PickerMode
  // Any of these (mood chips); empty = every genre
  genres: readonly string[]
}

export const DEFAULT_PICKER_OPTIONS: PickerOptions = { mode: 'either', genres: [] }

// Library mean rating for unrated shows; 7 when nothing is rated
export const FALLBACK_MEAN_RATING = 7
export const pickerMean = (data: TvSeries[]): number => avgRating(data) ?? FALLBACK_MEAN_RATING

// Not started / in progress shows for the mode, before genre narrowing (the chips' source)
export function pickerPool(data: TvSeries[], mode: PickerMode): TvSeries[] {
  return data.filter(s => {
    const p = progressOf(s)
    if (p === 'completed') return false
    return mode === 'either' || (mode === 'continue' ? p === 'inProgress' : p === 'notStarted')
  })
}

export function pickerCandidates(data: TvSeries[], { mode, genres }: PickerOptions): TvSeries[] {
  const pool = pickerPool(data, mode)
  if (!genres.length) return pool
  const wanted = new Set(genres)
  return pool.filter(s => s.genres.some(g => wanted.has(g)))
}

// Genres present in a pool, most shows first then by name
export const pickerGenres = (pool: TvSeries[]): string[] => rankedValues(pool, s => s.genres)

// Switch mode, dropping selected genres the new mode's pool doesn't have — their chips disappear,
// so they would keep narrowing the pick with no visible way to turn them off
export function withPickerMode(data: TvSeries[], options: PickerOptions, mode: PickerMode): PickerOptions {
  const available = new Set(pickerGenres(pickerPool(data, mode)))
  return { mode, genres: options.genres.filter(g => available.has(g)) }
}

// 1 + (rating above 5)²: a 9.0 show is ~5× as likely as a 6.0, low ratings stay possible;
// unknown rating = the library mean
export function pickerWeight(s: TvSeries, mean: number): number {
  const above = Math.max(0, (s.voteAverage ?? mean) - 5)
  return 1 + above * above
}

// One weighted draw. `exclude` (the current suggestion) is skipped while there's an alternative,
// so "Pick again" always changes the show. Empty pool → null.
export function pickWeighted(
  candidates: readonly TvSeries[],
  mean: number,
  random: () => number = Math.random,
  exclude?: TvSeries | null
): TvSeries | null {
  const pool = exclude && candidates.length > 1 ? candidates.filter(s => s !== exclude) : candidates
  if (!pool.length) return null
  const weights = pool.map(s => pickerWeight(s, mean))
  let target = random() * weights.reduce((sum, w) => sum + w, 0)
  for (let i = 0; i < pool.length; i++) {
    target -= weights[i]
    if (target < 0) return pool[i]
  }
  return pool[pool.length - 1] // random() → 1 edge / float rounding
}
