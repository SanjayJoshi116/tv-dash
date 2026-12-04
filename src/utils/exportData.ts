import Papa from 'papaparse'
import type { Bucket, PartialSeason, TvSeries, TvData } from '../types/series'
import { CSV_COLUMNS, FORMULA_START, formatPartialSeason, type ColumnKind } from './parseSeriesCsv'
import {
  ageRatingDistribution,
  avgRating,
  completionByGenre,
  completionRate,
  genreDistribution,
  languageDistribution,
  networkDistribution,
  ratingBuckets,
  seasonsWatchedDepth,
  showsByYear,
  statusDistribution,
  topActors,
  topByWatchTime,
  topCreators,
  totalEpisodesWatched,
  totalHoursWatched,
  watchTimeByDecade,
  watchTimeByYear,
} from './derive'
import type { Scope } from './showFilters'
import type { PersonalData } from '../types/personal'
import { personalEntry } from './personal'

// Shows CSV / Statistics JSON export: pure builders (the download itself is utils/download.ts).

// A text cell a spreadsheet would run as a formula gets a leading apostrophe; the app's parser
// (unguardCell) drops it again, so an exported file re-imports unchanged
export const safeCell = (s: string): string => (FORMULA_START.test(s) ? `'${s}` : s)

function cell(kind: ColumnKind, value: unknown): string {
  if (value == null) return ''
  switch (kind) {
    case 'list':
      return safeCell((value as string[]).join(', '))
    case 'numberList':
      return (value as number[]).join(', ')
    case 'partial':
      return formatPartialSeason(value as PartialSeason)
    case 'string':
    case 'optString':
    case 'poster':
      return safeCell(value as string)
    default:
      // Numbers as plain numbers (no locale formatting); exempt from the guard
      return String(value)
  }
}

const BOM = '\uFEFF'

// The same columns and list formatting as tv_series.csv; unknowns as empty cells. BOM first (so
// Excel reads UTF-8), CRLF rows, Papa quotes cells with commas / quotes / newlines.
// "Export CSV with my notes": the user's own marks after the standard columns. The parser maps
// columns by header, so these are ignored when the file is opened again.
export const PERSONAL_EXPORT_COLUMNS = ['Favorite', 'My Rating', 'Dropped', 'Notes'] as const

function personalCells(personal: PersonalData, s: TvSeries): string[] {
  const e = personalEntry(personal, s.tvId)
  return [
    e?.favorite ? 'yes' : '',
    e?.myRating != null ? String(e.myRating) : '',
    e?.dropped ? 'yes' : '',
    safeCell(e?.notes ?? ''),
  ]
}

export function toSeriesCsv(rows: TvData, personal?: PersonalData): string {
  const fields: string[] = CSV_COLUMNS.map((c) => c.header)
  if (personal) fields.push(...PERSONAL_EXPORT_COLUMNS)
  const data = rows.map((s) => {
    const cells = CSV_COLUMNS.map((c) => cell(c.kind, s[c.field]))
    return personal ? [...cells, ...personalCells(personal, s)] : cells
  })
  // Array-of-rows form: with no data rows it's just the header line (the { fields, data } form
  // would end the header with a newline)
  return BOM + Papa.unparse([fields, ...data], { quotes: false, newline: '\r\n' })
}

export interface StatsExport {
  exportedAt: string
  // null = the whole library
  scope: Scope | null
  summary: {
    shows: number
    hours: number
    episodes: number
    avgRating: number | null
    completion: number
  }
  charts: Record<string, unknown>
}

// Bucket rows under the export's field names (a user-visible contract, older than Bucket): key →
// keyName, value → valueName, extras kept after them
const named = <K, X>(rows: readonly Bucket<K, X>[], keyName: string, valueName: string) =>
  rows.map(({ key, value, ...extra }) => ({ [keyName]: key, [valueName]: value, ...extra }))

// Statistics for `data` (already the scoped subset) — the same derive helpers the charts use
export function statsExport(
  data: TvData,
  scope: Scope | null,
  now: Date = new Date()
): StatsExport {
  return {
    exportedAt: now.toISOString(),
    scope,
    summary: {
      shows: data.length,
      hours: totalHoursWatched(data),
      episodes: totalEpisodesWatched(data),
      avgRating: avgRating(data),
      completion: completionRate(data),
    },
    charts: {
      genres: named(genreDistribution(data), 'name', 'value'),
      statuses: named(statusDistribution(data), 'name', 'value'),
      languages: named(languageDistribution(data), 'name', 'value'),
      ageRatings: named(ageRatingDistribution(data), 'name', 'value'),
      showsByFirstAirYear: named(showsByYear(data), 'year', 'count'),
      topByWatchTime: topByWatchTime(data).map((s) => ({
        tvId: s.tvId,
        name: s.name,
        minutes: s.totalRuntimeWatched,
      })),
      seasonsWatchedDepth: named(seasonsWatchedDepth(data), 'depth', 'count'),
      watchTimeByDecade: named(watchTimeByDecade(data), 'decade', 'hours'),
      watchTimeByYear: named(watchTimeByYear(data), 'year', 'hours'),
      ratingBuckets: named(ratingBuckets(data), 'range', 'count'),
      ratingVsPopularity: data
        .filter((s) => s.voteAverage != null)
        .map((s) => ({
          tvId: s.tvId,
          name: s.name,
          rating: s.voteAverage,
          popularity: s.popularity,
        })),
      completionByGenre: named(completionByGenre(data), 'genre', 'pct'),
      networks: named(networkDistribution(data), 'name', 'value'),
      actors: named(topActors(data), 'name', 'count'),
      creators: named(topCreators(data), 'name', 'count'),
    },
  }
}

const pad = (n: number) => String(n).padStart(2, '0')

// tv-shows-YYYY-MM-DD.csv / tv-stats-YYYY-MM-DD.json — the user's local date (unlike CSV dates,
// which are UTC)
export function exportFileName(
  kind: 'shows' | 'shows-notes' | 'stats' | 'personal',
  date: Date
): string {
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  if (kind === 'personal') return `tv-notes-${day}.json`
  if (kind === 'shows-notes') return `tv-shows-notes-${day}.csv`
  return kind === 'shows' ? `tv-shows-${day}.csv` : `tv-stats-${day}.json`
}
