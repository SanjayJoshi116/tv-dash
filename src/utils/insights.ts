import type { TvSeries } from '../types/series'
import { avgRating, watchTimeByDecade } from './derive'
import { progressOf } from './showFilters'

// Auto insights: numbers only (pure, tested); the sentences live in InsightsCard.

// Minimum data per insight — below it the insight is omitted
export const INSIGHT_MIN = {
  // Shows a genre needs to take part in the completion gap
  genreShows: 5,
  // Rated shows each of completed / not started needs for the rating comparison
  ratedPerGroup: 5,
  // Total watch time (minutes) for the watch-time insights
  totalWatchMinutes: 60,
  // Percentage points a completion gap needs to be worth stating
  completionGapPoints: 15,
} as const

export type Insight =
  | { kind: 'genreShare'; genre: string; pct: number }
  | { kind: 'completionGap'; high: { genre: string; pct: number }; low: { genre: string; pct: number } }
  | { kind: 'ratingByProgress'; completed: number; notStarted: number }
  | { kind: 'topDecade'; decade: string; from: number; to: number; hours: number }

const totalMinutes = (data: TvSeries[]) => data.reduce((sum, s) => sum + Math.max(0, s.totalRuntimeWatched), 0)

// The genre whose shows hold the most watch time, as a whole-number % of all watch time. A
// multi-genre show counts fully for each of its genres (like the charts), so this is "Drama shows
// make up N%", never a breakdown. Ties → alphabetical.
export function genreShareOfWatchTime(data: TvSeries[]): { genre: string; pct: number } | null {
  const total = totalMinutes(data)
  if (total < INSIGHT_MIN.totalWatchMinutes) return null
  const byGenre = new Map<string, number>()
  for (const s of data) {
    if (s.totalRuntimeWatched <= 0) continue
    new Set(s.genres).forEach(g => byGenre.set(g, (byGenre.get(g) ?? 0) + s.totalRuntimeWatched))
  }
  const top = [...byGenre].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
  return top ? { genre: top[0], pct: Math.round((top[1] / total) * 100) } : null
}

// Episode completion per genre (watched / total episodes, whole %), genres with ≥ genreShows shows
// that have a known episode count; the highest vs the lowest when the gap is big enough
export function completionGap(data: TvSeries[]): Extract<Insight, { kind: 'completionGap' }> | null {
  const acc = new Map<string, { shows: number; watched: number; total: number }>()
  for (const s of data) {
    if (s.totalEpisodes <= 0) continue
    new Set(s.genres).forEach(g => {
      const a = acc.get(g) ?? { shows: 0, watched: 0, total: 0 }
      a.shows++
      a.watched += Math.max(0, Math.min(s.episodesWatched, s.totalEpisodes))
      a.total += s.totalEpisodes
      acc.set(g, a)
    })
  }
  const rows = [...acc]
    .filter(([, a]) => a.shows >= INSIGHT_MIN.genreShows)
    .map(([genre, a]) => ({ genre, pct: Math.round((a.watched / a.total) * 100) }))
    .sort((a, b) => b.pct - a.pct || a.genre.localeCompare(b.genre))
  if (rows.length < 2) return null
  const high = rows[0]
  const low = rows[rows.length - 1]
  return high.pct - low.pct >= INSIGHT_MIN.completionGapPoints ? { kind: 'completionGap', high, low } : null
}

// Average rating of completed vs not-started shows, each from ≥ ratedPerGroup rated shows
export function ratingByProgress(data: TvSeries[]): { completed: number; notStarted: number } | null {
  const rated = (p: 'completed' | 'notStarted') => data.filter(s => s.voteAverage != null && progressOf(s) === p)
  const completed = rated('completed')
  const notStarted = rated('notStarted')
  if (completed.length < INSIGHT_MIN.ratedPerGroup || notStarted.length < INSIGHT_MIN.ratedPerGroup) return null
  return { completed: avgRating(completed) as number, notStarted: avgRating(notStarted) as number }
}

// The first-air decade with the most watch time (earliest on a tie)
export function topDecadeByWatchTime(data: TvSeries[]): Omit<Extract<Insight, { kind: 'topDecade' }>, 'kind'> | null {
  if (totalMinutes(data) < INSIGHT_MIN.totalWatchMinutes) return null
  const top = watchTimeByDecade(data).reduce<ReturnType<typeof watchTimeByDecade>[number] | null>(
    (best, d) => (best == null || d.hours > best.hours ? d : best), null
  )
  return top && top.hours > 0 ? { decade: top.decade, from: top.from, to: top.to, hours: top.hours } : null
}

// Every insight that meets its minimum data, in a fixed order
export function buildInsights(data: TvSeries[]): Insight[] {
  const out: Insight[] = []
  const share = genreShareOfWatchTime(data)
  if (share) out.push({ kind: 'genreShare', ...share })
  const gap = completionGap(data)
  if (gap) out.push(gap)
  const ratings = ratingByProgress(data)
  if (ratings) out.push({ kind: 'ratingByProgress', ...ratings })
  const decade = topDecadeByWatchTime(data)
  if (decade) out.push({ kind: 'topDecade', ...decade })
  return out
}
