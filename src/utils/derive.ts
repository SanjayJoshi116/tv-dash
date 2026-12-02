import type { NameCount, NameValue, TvSeries } from '../types/series'
import { getTvIndex } from './tvIndex'
import { LOCALE, displayedRating, formatRating } from './format'

// The show a `/shows/:id` param points at — one lookup for Show Detail and the page title.
// Canonical ids only (TV IDs are positive integers): `0x1`, `1e0`, `01`, ` 1` are not show 1.
export function findShow(data: TvSeries[], id: string | undefined): TvSeries | undefined {
  if (id == null || !/^[1-9]\d*$/.test(id)) return undefined
  return getTvIndex(data).byId.get(Number(id))
}

// CSV rows have no timestamp field — last row = most recently watched.
export function recentFirst(data: TvSeries[]): TvSeries[] {
  return [...data].reverse()
}

// Unrounded total watch time; the totals below (and milestones' floored hours) round it their way
export function sumMinutesWatched(data: TvSeries[]): number {
  return data.reduce((sum, s) => sum + s.totalRuntimeWatched, 0)
}

export function totalHoursWatched(data: TvSeries[]): number {
  return Math.round(sumMinutesWatched(data) / 60)
}

export function totalMinutesWatched(data: TvSeries[]): number {
  return Math.round(sumMinutesWatched(data))
}

export function totalYearsWatched(data: TvSeries[]): number {
  return sumMinutesWatched(data) / 525600
}

// "12 / 24 eps" — or "3 eps" when the total is unknown (0)
export const episodesLabel = (watched: number, total: number) => (total > 0 ? `${watched} / ${total} eps` : `${watched} eps`)

// "1 show" / "N shows"
export const showCount = (n: number) => `${n} ${n === 1 ? 'show' : 'shows'}`

// A show's display name; a blank Name in the CSV → 'Untitled show'
export const showName = (s: Pick<TvSeries, 'name'>): string => s.name || 'Untitled show'

// A show link's accessible name: name, first-air year, displayed rating, progress — unknown parts
// left out (never read as '–'). "Breaking Bad, 2008, rated 8.9, 62 of 62 episodes watched"
export function showAccessibleName(
  s: Pick<TvSeries, 'name' | 'firstAirYear' | 'voteAverage' | 'episodesWatched' | 'totalEpisodes'>,
  // The user's own marks (personal data), when the caller has them
  mine?: { favorite?: boolean; dropped?: boolean },
): string {
  return [
    showName(s),
    s.firstAirYear != null ? String(s.firstAirYear) : null,
    s.voteAverage != null ? `rated ${formatRating(s.voteAverage)}` : null,
    s.totalEpisodes > 0 ? `${Math.max(0, s.episodesWatched)} of ${s.totalEpisodes} episodes watched` : null,
    mine?.favorite ? 'favorite' : null,
    mine?.dropped ? 'dropped' : null,
  ].filter(Boolean).join(', ')
}

// null when no show is rated — callers format with formatRating and color with ratingColor
export function avgRating(data: TvSeries[]): number | null {
  const ratings = data.flatMap(s => (s.voteAverage != null ? [s.voteAverage] : []))
  if (!ratings.length) return null
  return ratings.reduce((sum, v) => sum + v, 0) / ratings.length
}

// Descending comparator with unknown (null) values last — for rating / year sorts
export function compareDescNullsLast(a: number | null, b: number | null): number {
  if (a == null || b == null) return (a == null ? 1 : 0) - (b == null ? 1 : 0)
  return b - a
}

// Ascending comparator with unknown (null) values last — negating for compareDescNullsLast would misplace nulls
export function compareAscNullsLast(a: number | null, b: number | null): number {
  if (a == null || b == null) return (a == null ? 1 : 0) - (b == null ? 1 : 0)
  return a - b
}

// Unwatched episodes, never below zero (over-watched rows → 0)
export function episodesLeft(s: TvSeries): number {
  return Math.max(0, s.totalEpisodes - s.episodesWatched)
}

// Remaining watch time in minutes; null when the episode runtime is unknown
export function minutesLeft(s: TvSeries): number | null {
  return s.episodeRuntime == null ? null : episodesLeft(s) * s.episodeRuntime
}

// Lowest season in 1..seasons not yet watched; null when the count is unknown or all are watched
export function nextSeason(s: TvSeries): number | null {
  if (s.seasons == null) return null
  const watched = new Set(s.seasonsWatched)
  for (let n = 1; n <= s.seasons; n++) if (!watched.has(n)) return n
  return null
}

// Row with the largest non-null `pick` value (first in data order on ties); undefined if none
export function maxBy(data: TvSeries[], pick: (s: TvSeries) => number | null): TvSeries | undefined {
  let best: TvSeries | undefined
  let bestVal = -Infinity
  for (const s of data) {
    const v = pick(s)
    if (v != null && v > bestVal) { best = s; bestVal = v }
  }
  return best
}

const byName = new Intl.Collator(LOCALE).compare

/**
 * Counts per key, most first, ties by name (pinned-locale collator) — so chart order never depends on CSV
 * row order. `keys` picks a show's key(s): a string, a list, or null (show not counted). A show
 * counts once per distinct key. A Map, so keys like 'constructor' are safe. Optional `n` = top n.
 */
export function countBy(data: readonly TvSeries[], keys: (s: TvSeries) => string | null | readonly string[], n?: number): NameValue[] {
  const counts = new Map<string, number>()
  for (const s of data) {
    const k = keys(s)
    if (k == null) continue
    for (const key of typeof k === 'string' ? [k] : new Set(k)) counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const ranked = [...counts]
    .sort((a, b) => b[1] - a[1] || byName(a[0], b[0]))
    .map(([name, value]) => ({ name, value }))
  return n == null ? ranked : ranked.slice(0, n)
}

export function uniqueGenres(data: TvSeries[]): string[] {
  const set = new Set<string>()
  data.forEach(s => s.genres.forEach(g => set.add(g)))
  return Array.from(set).sort()
}

export function genreDistribution(data: TvSeries[]): NameValue[] {
  return countBy(data, s => s.genres)
}

// 10 one-point bands by the *displayed* (one-decimal) rating, like formatRating and the Shows
// rating filter — so a band's count equals its drill-down list. `min` / `max` = the band as a
// rating filter range (band i → i–i.9, the last one 9–10).
export function ratingBuckets(data: TvSeries[]): { range: string; count: number; min: number; max: number }[] {
  const buckets = Array.from({ length: 10 }, (_, i) => ({
    range: `${i}-${i + 1}`,
    count: 0,
    min: i,
    max: i === 9 ? 10 : (i * 10 + 9) / 10, // same division as the displayed rating — no float drift
  }))
  data.forEach(s => {
    if (s.voteAverage != null) {
      const idx = Math.min(Math.floor(displayedRating(s.voteAverage)), 9)
      buckets[idx].count++
    }
  })
  return buckets
}

export function showsByYear(data: TvSeries[]): { year: number; count: number }[] {
  const counts: Record<number, number> = {}
  data.forEach(s => {
    if (s.firstAirYear != null) counts[s.firstAirYear] = (counts[s.firstAirYear] || 0) + 1
  })
  return Object.entries(counts)
    .map(([year, count]) => ({ year: Number(year), count }))
    .sort((a, b) => a.year - b.year)
}

export function topByWatchTime(data: TvSeries[], n = 10): TvSeries[] {
  return [...data].sort((a, b) => b.totalRuntimeWatched - a.totalRuntimeWatched).slice(0, n)
}

export function statusDistribution(data: TvSeries[]): NameValue[] {
  return countBy(data, s => s.status || null)
}

// A show counts once per network (countBy dedupes; parseSeriesCsv already does)
export function networkDistribution(data: TvSeries[], n = 10): NameValue[] {
  return countBy(data, s => s.networks, n)
}

// `from` / `to` = the decade's first / last year (a Shows years range)
export function watchTimeByDecade(data: TvSeries[]): { decade: string; hours: number; from: number; to: number }[] {
  const totals: Record<number, number> = {}
  data.forEach(s => {
    if (s.firstAirYear != null && s.totalRuntimeWatched > 0) {
      const decade = Math.floor(s.firstAirYear / 10) * 10
      totals[decade] = (totals[decade] || 0) + s.totalRuntimeWatched
    }
  })
  return Object.entries(totals)
    .map(([decade, mins]) => ({ decade: `${decade}s`, hours: Math.round(mins / 60), from: Number(decade), to: Number(decade) + 9 }))
    .sort((a, b) => a.from - b.from)
}

export function totalEpisodesWatched(data: TvSeries[]): number {
  return data.reduce((sum, s) => sum + s.episodesWatched, 0)
}

export function completionRate(data: TvSeries[]): number {
  const total = data.reduce((sum, s) => sum + s.totalEpisodes, 0)
  const watched = totalEpisodesWatched(data)
  if (!total) return 0
  return Math.round((watched / total) * 100)
}

// Mean episode runtime (minutes) over shows with a known runtime; null when none is known
export function avgEpisodeRuntime(data: TvSeries[]): number | null {
  const known = data.flatMap(s => (s.episodeRuntime != null ? [s.episodeRuntime] : []))
  return known.length ? Math.round(known.reduce((a, b) => a + b, 0) / known.length) : null
}

export function topGenreByWatchTime(data: TvSeries[]): string {
  const totals: Record<string, number> = Object.create(null)
  data.forEach(s => {
    if (s.totalRuntimeWatched > 0) {
      s.genres.forEach(g => { totals[g] = (totals[g] || 0) + s.totalRuntimeWatched })
    }
  })
  const entries = Object.entries(totals)
  if (!entries.length) return '–'
  return entries.sort((a, b) => b[1] - a[1])[0][0]
}

export function watchTimeByYear(data: TvSeries[]): { year: number; hours: number }[] {
  const totals: Record<number, number> = {}
  data.forEach(s => {
    if (s.firstAirYear != null && s.totalRuntimeWatched > 0) {
      totals[s.firstAirYear] = (totals[s.firstAirYear] || 0) + s.totalRuntimeWatched
    }
  })
  return Object.entries(totals)
    .map(([year, mins]) => ({ year: Number(year), hours: Math.round(mins / 60) }))
    .sort((a, b) => a.year - b.year)
}

export function completionByGenre(data: TvSeries[]): { genre: string; pct: number }[] {
  const acc: Record<string, { watched: number; total: number }> = Object.create(null)
  data.forEach(s => {
    if (!s.totalEpisodes) return
    s.genres.forEach(g => {
      if (!acc[g]) acc[g] = { watched: 0, total: 0 }
      acc[g].watched += s.episodesWatched
      acc[g].total += s.totalEpisodes
    })
  })
  return Object.entries(acc)
    .filter(([, { total }]) => total > 0)
    .map(([genre, { watched, total }]) => ({ genre, pct: Math.round((watched / total) * 100) }))
    .sort((a, b) => b.pct - a.pct)
}

export function topActors(data: TvSeries[], n = 10): NameCount[] {
  return countBy(data, s => s.actors, n).map(({ name, value }) => ({ name, count: value }))
}

export function topCreators(data: TvSeries[], n = 10): NameCount[] {
  return countBy(data, s => s.creators, n).map(({ name, value }) => ({ name, count: value }))
}

// English names for ISO language codes, created on first use (not at import)
let languageNames: Intl.DisplayNames | undefined

// Display name for an ISO language code. Uppercase code when it has no name: a malformed tag
// (RangeError), a well-formed unknown one (echoed back unchanged), or no Intl.DisplayNames
export function languageName(code: string): string {
  const fallback = code.toUpperCase()
  try {
    const name = (languageNames ??= new Intl.DisplayNames([LOCALE], { type: 'language' })).of(code)
    return name && name.toLowerCase() !== code.toLowerCase() ? name : fallback
  } catch {
    return fallback
  }
}

// [earliest, latest] known first-air year, or null when none is known
export function yearBounds(data: TvSeries[]): [number, number] | null {
  let min = Infinity
  let max = -Infinity
  for (const s of data) {
    if (s.firstAirYear == null) continue
    if (s.firstAirYear < min) min = s.firstAirYear
    if (s.firstAirYear > max) max = s.firstAirYear
  }
  return min === Infinity ? null : [min, max]
}

// Every value of a list field, by number of shows having it (most first, then by name); a value
// repeated within one show counts once
export function rankedValues(data: readonly TvSeries[], pick: (s: TvSeries) => readonly string[]): string[] {
  return countBy(data, pick).map(r => r.name)
}

// Every network in the data, most shows first, then by name
export const uniqueNetworks = (data: TvSeries[]): string[] => rankedValues(data, s => s.networks)

// By ISO code (the Shows language filter needs it); `name` = display name for the chart
// Ties by the displayed name (Chinese before English), not the code — before the top-n cut
export function languageDistribution(data: TvSeries[], n = 10): (NameValue & { code: string })[] {
  return countBy(data, s => s.language)
    .map(({ name: code, value }) => ({ name: languageName(code), value, code }))
    .sort((a, b) => b.value - a.value || byName(a.name, b.name))
    .slice(0, n)
}

export function ageRatingDistribution(data: TvSeries[]): NameValue[] {
  return countBy(data, s => s.ageRating)
}

export function seasonsWatchedDepth(data: TvSeries[]): { depth: string; count: number }[] {
  const buckets = [
    { depth: '1 season',   count: 0 },
    { depth: '2 seasons',  count: 0 },
    { depth: '3 seasons',  count: 0 },
    { depth: '4+ seasons', count: 0 },
  ]
  data.forEach(s => {
    const n = s.seasonsWatched.length
    if (n === 0) return
    if (n <= 3) buckets[n - 1].count++
    else buckets[3].count++
  })
  return buckets
}

// "More like this" weights: genre / keyword overlap are Jaccard (0–1, separate so a show without
// keywords still matches on genres); a shared creator is a stronger signal than a shared network
export const SIMILARITY_WEIGHTS = { genres: 1, keywords: 1, creator: 0.5, network: 0.25 } as const

// Share of distinct values two lists have in common (0 when both are empty)
function jaccard(a: ReadonlySet<string>, b: readonly string[]): number {
  const bs = new Set(b)
  let shared = 0
  for (const v of bs) if (a.has(v)) shared++
  const union = a.size + bs.size - shared
  return union === 0 ? 0 : shared / union
}

const sharesAny = (a: ReadonlySet<string>, b: readonly string[]) => b.some(v => a.has(v))

// Up to n other shows most like `target` (exact-string Set matches — never object keys). Score 0 →
// never suggested. Ties: rating (unknown last), then later CSV row (= more recently watched) first.
export function similarShows(target: TvSeries, data: TvSeries[], n = 6): TvSeries[] {
  const genres = new Set(target.genres)
  const keywords = new Set(target.keywords)
  const creators = new Set(target.creators)
  const networks = new Set(target.networks)
  const W = SIMILARITY_WEIGHTS
  const scored: { s: TvSeries; score: number; index: number }[] = []
  data.forEach((s, index) => {
    if (s.tvId === target.tvId) return
    const score =
      W.genres * jaccard(genres, s.genres) +
      W.keywords * jaccard(keywords, s.keywords) +
      (sharesAny(creators, s.creators) ? W.creator : 0) +
      (sharesAny(networks, s.networks) ? W.network : 0)
    if (score > 0) scored.push({ s, score, index })
  })
  scored.sort((a, b) => b.score - a.score || compareDescNullsLast(a.s.voteAverage, b.s.voteAverage) || b.index - a.index)
  return scored.slice(0, n).map(x => x.s)
}

export interface WatchOrderNeighbors {
  position: number // 1 = first watched
  total: number
  before: TvSeries | null
  after: TvSeries | null
}

// Where a show sits in watch order (CSV row order — later = watched more recently) and the shows
// watched just before / after it. `null` when the id isn't in the data.
export function watchOrderNeighbors(data: TvSeries[], tvId: number): WatchOrderNeighbors | null {
  const index = getTvIndex(data).position.get(tvId)
  if (index === undefined) return null
  return { position: index + 1, total: data.length, before: data[index - 1] ?? null, after: data[index + 1] ?? null }
}

export interface LibraryRank {
  rank: number // 1 = highest; equal values share a rank (1, 1, 3)
  of: number // shows with a known value
}

// Where `series` sits in the whole library by `pick` (higher = better). `null` when its own value
// is unknown; other shows' unknown values aren't counted. 0 is a known value (a 0-minute show is
// genuinely last).
export function libraryRank(data: TvSeries[], series: TvSeries, pick: (s: TvSeries) => number | null): LibraryRank | null {
  const own = pick(series)
  if (own == null) return null
  let of = 0
  let higher = 0
  for (const s of data) {
    const v = pick(s)
    if (v == null) continue
    of++
    if (v > own) higher++
  }
  // `series` normally comes from `data`; count it if not, so rank never exceeds `of`
  if (!data.includes(series)) of++
  return { rank: higher + 1, of }
}

// The library's top 10% by this rank — only for libraries with ≥ 10 known values
export const isTopTenth = (r: LibraryRank | null): boolean => r != null && r.of >= 10 && r.rank <= Math.ceil(r.of * 0.1)
