import type { MineFilter } from './personal'
import type { TvSeries } from './series'

// Shows-page filter state (FilterBar UI + ShowsPage filtering/persistence)

// TvSeries fields holding a number (or null = unknown)
type NumericField = {
  [K in keyof TvSeries]: TvSeries[K] extends number | null ? K : never
}[keyof TvSeries]
type AssertNumeric<K extends NumericField> = K

// Sorted by the field's value, nulls last — a rename or a non-numeric field fails to compile
export type NumericSortKey = AssertNumeric<
  'voteAverage' | 'popularity' | 'firstAirYear' | 'totalRuntimeWatched' | 'episodesWatched'
>
// progress = share of episodes watched (derived, so not a NumericSortKey); myRating = the user's own
// rating (personal data, not a TvSeries field)
export type SortKey = 'recentFirst' | 'name' | 'progress' | 'myRating' | NumericSortKey
// null in Filters = the key's default direction (desc; asc for name) — keeps URLs / saves clean
export type SortDir = 'asc' | 'desc'

// Watch progress from episodesWatched vs totalEpisodes (showFilters.ts progressOf); 'all' = no filter
export type Progress = 'all' | 'notStarted' | 'inProgress' | 'completed'

// Genre match: 'all' = every selected genre (AND, default), 'any' = at least one (OR)
export type GenreMode = 'all' | 'any'

// Inclusive [min, max]; null = inactive (full span — never stored, so it can't go stale)
export type Range = readonly [number, number]

export interface Filters {
  search: string
  genres: TvSeries['genres']
  // Any of these statuses (selection order); [] = no status filter. Plain strings: a status filter
  // may name a status the data doesn't have yet (dropped by sanitizeFilters once data loads)
  statuses: readonly string[]
  sortBy: SortKey
  sortDir: SortDir | null
  progress: Progress
  // 0–10, compared against the displayed one-decimal rating
  rating: Range | null
  // First-air years, integers; clamped to the library span by sanitizeFilters
  years: Range | null
  // ISO codes (TvSeries.language)
  languages: readonly string[]
  networks: readonly string[]
  genreMode: GenreMode
  // The user's own marks (personal data): favorites / rated by me / dropped; null = inactive
  mine: MineFilter | null
}
