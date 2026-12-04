import type { Progress } from './filters'

// TMDB statuses the UI knows (order = display order, e.g. FilterBar / sortStatuses). Colors per
// status live in constants/colors.ts STATUSES, keyed off this list.
export const KNOWN_STATUSES = [
  'Returning Series',
  'Ended',
  'Canceled',
  'In Production',
  'Planned',
  'Pilot',
] as const
export type KnownStatus = (typeof KNOWN_STATUSES)[number]

// TMDB's TV genre list (not its movie genres: no plain Action / Thriller / Horror in TV data). Tag
// colors per genre live in constants/colors.ts, keyed off this list.
export const KNOWN_GENRES = [
  'Action & Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Family',
  'Kids',
  'Mystery',
  'News',
  'Reality',
  'Sci-Fi & Fantasy',
  'Soap',
  'Talk',
  'War & Politics',
  'Western',
] as const
export type TvGenre = (typeof KNOWN_GENRES)[number]

// A TMDB TV ID: a positive integer the parser (kind 'id') or parseTvId (utils/tvId.ts) produced.
// Tests use tvId() from series.fixture.ts
export type TvId = number & { readonly __brand: 'TvId' }

// A real calendar date as YYYY-MM-DD (format.ts isIsoDate). Only parseSeriesCsv's `date` column
// kind creates one; tests use isoDate() from series.fixture.ts
export type IsoDate = string & { readonly __brand: 'IsoDate' }

// Missing values are normalized once in parseSeriesCsv: `null` means "unknown" (blank, 0 or
// 'N/A' in the CSV; for dates also anything not YYYY-MM-DD) — consumers check `!= null`, never `> 0` or `=== 'N/A'`
export interface TvSeries {
  readonly tvId: TvId
  readonly name: string
  readonly language: string | null
  readonly seasons: number | null
  readonly episodeRuntime: number | null
  readonly firstAirYear: number | null
  // Known TV genres autocomplete; any other CSV value is still accepted
  readonly genres: readonly (TvGenre | (string & {}))[]
  readonly creators: readonly string[]
  readonly networks: readonly string[]
  // Known TMDB statuses autocomplete; any other CSV value is still accepted
  // (`string & {}` stops TS collapsing the union to plain `string`)
  readonly status: KnownStatus | (string & {})
  readonly totalEpisodes: number
  readonly lastEpisodeAirDate: IsoDate | null
  readonly popularity: number
  readonly voteCount: number
  readonly voteAverage: number | null
  readonly actors: readonly string[]
  readonly keywords: readonly string[]
  readonly firstAirDate: IsoDate | null
  readonly overview: string | null
  readonly tagline: string | null
  readonly posterUrl: string | null
  readonly ageRating: string | null
  // Unique positive season numbers (deduped at parse time) — .length is the count watched
  readonly seasonsWatched: readonly number[]
  readonly episodesWatched: number
  readonly totalRuntimeWatched: number
  // The date the generator last added watched seasons (v0.4.182); null on older rows / files.
  // Display only — "recent" order stays the CSV row order
  readonly lastWatched: IsoDate | null
  // The one season in progress (v0.4.183, Partial Season `S3:5/8`); null when none / older files.
  // Its episodes are already part of episodesWatched / totalRuntimeWatched
  readonly partialSeason: PartialSeason | null
}

// `episodes` watched of `season` (≥ 1, and < `total` when the season's episode count is known)
export interface PartialSeason {
  readonly season: number
  readonly episodes: number
  readonly total: number | null
}

// The published library: read-only, so no page can reorder or edit the shared rows (CSV order =
// watch order, and getTvIndex caches per array identity)
export type TvData = readonly TvSeries[]

// Per-show derived values, computed once per data array (getTvIndex(data).view(show) / .views).
// Holds the show instead of extending it, so show identity (byId, React keys, memo) is kept
export interface TvSeriesView {
  readonly show: TvSeries
  // episodesWatched / totalEpisodes clamped to [0, 1]; null when the total is unknown (0)
  readonly progress: number | null
  readonly progressState: Exclude<Progress, 'all'>
  // Position in the data array: 0 = watched first, last = most recently watched
  readonly watchIndex: number
  // Minutes of unwatched episodes; null when the runtime is unknown
  readonly remainingMinutes: number | null
}

// One row shape for every derive.ts distribution (genres, years, rating bands, decades, …): the label
// `key` and a number `value` (count, hours or percent — the unit is the chart's, not the type's).
// Extras a chart needs (drill-down ranges, a language code) come in through X.
export type Bucket<K, X = unknown> = { key: K; value: number } & X

// Recharts dataKey strings for Bucket rows (dataKey isn't type-checked)
export const BUCKET_KEYS = { key: 'key', value: 'value' } as const satisfies Record<
  keyof Bucket<unknown>,
  string
>
