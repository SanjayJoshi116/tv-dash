import type { TvSeries, TvData } from '../types/series'
import { avgRating, rankedValues } from './derive'
import { getTvIndex } from './tvIndex'
import { minutesLeft } from './progress'

// "What should I watch?" — pure: candidate pool, weights, one weighted draw (RNG injected).

// continue = in progress, start = not started; completed shows are never candidates
export type PickerMode = 'either' | 'continue' | 'start'

// Minutes the user has (the dialog's time control); 'any' = no budget. Never saved
export const PICKER_BUDGETS = ['any', 30, 60, 180] as const
export type PickerBudget = (typeof PICKER_BUDGETS)[number]

export interface PickerOptions {
  mode: PickerMode
  // Any of these (mood chips); empty = every genre
  genres: readonly string[]
  // Only the user's favorites (personal data)
  favoritesOnly: boolean
  // Shifts the odds toward shows that fit (budgetWeight); never removes a candidate
  budget: PickerBudget
}

export const DEFAULT_PICKER_OPTIONS: PickerOptions = {
  mode: 'either',
  genres: [],
  favoritesOnly: false,
  budget: 'any',
}

// Whether a show is one of the user's favorites — injected (like the RNG), so this module stays
// free of personal-data imports; none → no favorites
export type IsFavorite = (s: TvSeries) => boolean
const noFavorites: IsFavorite = () => false

// A favorite is this many times as likely as an otherwise equal show
export const FAVORITE_WEIGHT = 2

// Library mean rating for unrated shows; 7 when nothing is rated
export const FALLBACK_MEAN_RATING = 7
export const pickerMean = (data: TvData): number => avgRating(data) ?? FALLBACK_MEAN_RATING

// Not started / in progress shows for the mode, before genre narrowing (the chips' source)
export function pickerPool(data: TvData, mode: PickerMode): TvData {
  const index = getTvIndex(data)
  return data.filter((s) => {
    const p = index.view(s).progressState
    if (p === 'completed') return false
    return mode === 'either' || (mode === 'continue' ? p === 'inProgress' : p === 'notStarted')
  })
}

export function pickerCandidates(
  data: TvData,
  { mode, genres, favoritesOnly }: PickerOptions,
  isFavorite: IsFavorite = noFavorites
): TvData {
  const pool = pickerChipPool(data, mode, favoritesOnly, isFavorite)
  if (!genres.length) return pool
  const wanted = new Set(genres)
  return pool.filter((s) => s.genres.some((g) => wanted.has(g)))
}

// The pool the mood chips come from: the mode's pool, narrowed to favorites with Favorites only on
export function pickerChipPool(
  data: TvData,
  mode: PickerMode,
  favoritesOnly: boolean,
  isFavorite: IsFavorite = noFavorites
): TvData {
  const pool = pickerPool(data, mode)
  return favoritesOnly ? pool.filter(isFavorite) : pool
}

// Genres present in a pool, most shows first then by name
export const pickerGenres = (pool: TvData): string[] => rankedValues(pool, (s) => s.genres)

// Options with nothing the dialog can't show: Favorites only is dropped when the mode's pool has no
// favorite (its toggle hides — e.g. another tab un-favorited the last one), and selected genres the
// chip pool lacks are dropped (their chips disappear, so they would keep narrowing the pick with no
// visible way to turn them off). Same object when nothing changed.
export function normalizePickerOptions(
  data: TvData,
  options: PickerOptions,
  isFavorite: IsFavorite = noFavorites
): PickerOptions {
  const favoritesOnly = options.favoritesOnly && pickerPool(data, options.mode).some(isFavorite)
  const available = new Set(
    pickerGenres(pickerChipPool(data, options.mode, favoritesOnly, isFavorite))
  )
  const genres = options.genres.filter((g) => available.has(g))
  return favoritesOnly === options.favoritesOnly && genres.length === options.genres.length
    ? options
    : { ...options, favoritesOnly, genres }
}

// Switch mode, normalized for the new mode's pool
export function withPickerMode(
  data: TvData,
  options: PickerOptions,
  mode: PickerMode,
  isFavorite: IsFavorite = noFavorites
): PickerOptions {
  return normalizePickerOptions(data, { ...options, mode }, isFavorite)
}

// Time budget factors: a weight, not a filter (about half the real library has no runtime, so a
// filter would be inconsistent and could empty a narrowed pool) — nothing ever reaches 0
export const BUDGET_FIT_WEIGHT = 4 // episode runtime ≤ budget
export const BUDGET_UNKNOWN_WEIGHT = 1 // runtime unknown: neutral
export const BUDGET_LONG_WEIGHT = 0.25 // episode runtime > budget
export const BUDGET_FINISH_WEIGHT = 2 // on top of a fit: what's left (known) fits the budget too

export function budgetWeight(s: TvSeries, budget: PickerBudget): number {
  if (budget === 'any') return 1
  if (s.episodeRuntime == null) return BUDGET_UNKNOWN_WEIGHT
  if (s.episodeRuntime > budget) return BUDGET_LONG_WEIGHT
  const left = minutesLeft(s)
  return BUDGET_FIT_WEIGHT * (left != null && left <= budget ? BUDGET_FINISH_WEIGHT : 1)
}

// 1 + (rating above 5)²: a 9.0 show is ~5× as likely as a 6.0, low ratings stay possible;
// unknown rating = the library mean; a favorite counts FAVORITE_WEIGHT times; × budgetWeight
export function pickerWeight(
  s: TvSeries,
  mean: number,
  favorite = false,
  budget: PickerBudget = 'any'
): number {
  const above = Math.max(0, (s.voteAverage ?? mean) - 5)
  return (1 + above * above) * (favorite ? FAVORITE_WEIGHT : 1) * budgetWeight(s, budget)
}

// One weighted draw. `exclude` (the current suggestion) is skipped while there's an alternative,
// so "Pick again" always changes the show. Empty pool → null.
export function pickWeighted(
  candidates: TvData,
  mean: number,
  random: () => number = Math.random,
  exclude?: TvSeries | null,
  isFavorite: IsFavorite = noFavorites,
  budget: PickerBudget = 'any'
): TvSeries | null {
  const pool =
    exclude && candidates.length > 1 ? candidates.filter((s) => s !== exclude) : candidates
  if (!pool.length) return null
  const weights = pool.map((s) => pickerWeight(s, mean, isFavorite(s), budget))
  let target = random() * weights.reduce((sum, w) => sum + w, 0)
  for (let i = 0; i < pool.length; i++) {
    target -= weights[i] ?? 0
    if (target < 0) return pool[i] ?? null
  }
  return pool.at(-1) ?? null // random() → 1 edge / float rounding
}
