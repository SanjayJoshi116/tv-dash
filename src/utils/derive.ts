import type { Bucket, PartialSeason, TvId, TvSeries, TvData } from '../types/series'
import { getTvIndex } from './tvIndex'
import { parseTvId } from './tvId'
import { LOCALE, countLabel, displayedRating, formatCount, formatRating } from './format'
import { byName, rank, summarize } from './summary'
import { FIXED_RATING_SCALE, type RatingScale } from '../constants/colors'

// The show a `/shows/:id` param points at — one lookup for Show Detail and the page title.
// Canonical ids only (parseTvId): `0x1`, `1e0`, `01`, ` 1` are not show 1.
export function findShow(data: TvData, id: string | undefined): TvSeries | undefined {
  const tvId = parseTvId(id)
  return tvId == null ? undefined : getTvIndex(data).byId.get(tvId)
}

// CSV rows have no timestamp field — last row = most recently watched.
export function recentFirst(data: TvData): TvSeries[] {
  return data.toReversed()
}

// Unrounded total watch time; the totals below (and milestones' floored hours) round it their way
// (Totals and distributions read summarize(data) — one cached pass per data array, v0.4.117)
export function sumMinutesWatched(data: TvData): number {
  return summarize(data).minutesWatched
}

export function totalHoursWatched(data: TvData): number {
  return Math.round(sumMinutesWatched(data) / 60)
}

export function totalMinutesWatched(data: TvData): number {
  return Math.round(sumMinutesWatched(data))
}

export function totalYearsWatched(data: TvData): number {
  return sumMinutesWatched(data) / 525600
}

// "12 / 24 eps" — or "3 eps" when the total is unknown (0)
export const episodesLabel = (watched: number, total: number) =>
  total > 0 ? `${formatCount(watched)} / ${formatCount(total)} eps` : `${formatCount(watched)} eps`

// "1 show" / "1,234 shows"
export const showCount = (n: number) => countLabel(n, ['show', 'shows'])

// A show's display name; a blank Name in the CSV → 'Untitled show'
export const showName = (s: Pick<TvSeries, 'name'>): string => s.name || 'Untitled show'

// A show link's accessible name: name, first-air year, displayed rating, progress — unknown parts
// left out (never read as '–'). "Breaking Bad, 2008, rated 8.9, 62 of 62 episodes watched"
// The user's own marks, as words for a show link's accessible name ("favorite", "dropped")
export function personalMarks(mine?: { favorite?: boolean; dropped?: boolean }): string[] {
  return [mine?.favorite ? 'favorite' : null, mine?.dropped ? 'dropped' : null].filter(
    (m): m is string => m != null
  )
}

export function showAccessibleName(
  s: Pick<TvSeries, 'name' | 'firstAirYear' | 'voteAverage' | 'episodesWatched' | 'totalEpisodes'>,
  // The user's own marks (personal data), when the caller has them
  mine?: { favorite?: boolean; dropped?: boolean }
): string {
  return [
    showName(s),
    s.firstAirYear != null ? String(s.firstAirYear) : null,
    s.voteAverage != null ? `rated ${formatRating(s.voteAverage)}` : null,
    s.totalEpisodes > 0
      ? `${formatCount(Math.max(0, s.episodesWatched))} of ${countLabel(s.totalEpisodes, ['episode', 'episodes'])} watched`
      : null,
    ...personalMarks(mine),
  ]
    .filter(Boolean)
    .join(', ')
}

// null when no show is rated — callers format with formatRating and color with ratingColor
export function avgRating(data: TvData): number | null {
  const { ratingSum, ratingCount } = summarize(data)
  return ratingCount ? ratingSum / ratingCount : null
}

// Relative rating cutoffs (setting `ratingTiers: 'relative'`): high = 75th, mid = 10th percentile
// of the known ratings in the whole library (nearest rank, so each cutoff is a real rating) — never
// the filtered list, so a show's color doesn't move with the filters. Fewer than
// RELATIVE_SCALE_MIN_RATED rated shows → the fixed scale (percentiles of a handful are noise).
// Cached per data array, like getTvIndex.
export const RELATIVE_SCALE_MIN_RATED = 20
const scaleCache = new WeakMap<TvData, RatingScale>()

const nearestRank = (sorted: number[], p: number) =>
  sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)]

export function relativeRatingScale(data: TvData): RatingScale {
  let scale = scaleCache.get(data)
  if (!scale) {
    const rated = data
      .flatMap((s) => (s.voteAverage != null ? [s.voteAverage] : []))
      .sort((a, b) => a - b)
    const high = nearestRank(rated, 75)
    const mid = nearestRank(rated, 10)
    // Too few ratings (or none, so no rank) → the fixed scale
    scale =
      rated.length < RELATIVE_SCALE_MIN_RATED || high === undefined || mid === undefined
        ? FIXED_RATING_SCALE
        : Object.freeze({ high, mid })
    scaleCache.set(data, scale)
  }
  return scale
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

// The season in progress (Partial Season, v0.4.183); null when none, or when that season is also
// listed as watched or beyond a known season count (a hand-edited row; checkRow notices the latter)
export function seasonInProgress(s: TvSeries): PartialSeason | null {
  const p = s.partialSeason
  if (p == null || s.seasonsWatched.includes(p.season)) return null
  return s.seasons != null && p.season > s.seasons ? null : p
}

// The season in progress when there is one; else the lowest season in 1..seasons not yet watched;
// null when the count is unknown or all are watched
export function nextSeason(s: TvSeries): number | null {
  const inProgress = seasonInProgress(s)
  if (inProgress != null) return inProgress.season
  if (s.seasons == null) return null
  const watched = new Set(s.seasonsWatched)
  for (let n = 1; n <= s.seasons; n++) if (!watched.has(n)) return n
  return null
}

// Row with the largest non-null `pick` value (first in data order on ties); undefined if none
export function maxBy(data: TvData, pick: (s: TvSeries) => number | null): TvSeries | undefined {
  let best: TvSeries | undefined
  let bestVal = -Infinity
  for (const s of data) {
    const v = pick(s)
    if (v != null && v > bestVal) {
      best = s
      bestVal = v
    }
  }
  return best
}

type KeyPick = (s: TvSeries) => string | null | readonly string[]

/**
 * Weighted totals per key (v0.4.123), most first, ties by name (pinned-locale collator) — so chart
 * order never depends on CSV row order. `keys` picks a show's key(s): a string, a list, or null (show
 * not counted); a show adds its weight once per distinct key. Shows whose weight isn't > 0 are
 * skipped. A Map, so keys like 'constructor' are safe. Optional `n` = top n.
 */
export function sumBy(
  data: TvData,
  keys: KeyPick,
  weight: (s: TvSeries) => number,
  n?: number
): Bucket<string>[] {
  return rank(totalsBy(data, keys, weight), n)
}

// sumBy's totals, unranked (a lookup by key — e.g. Shows' facet option counts)
export function totalsBy(
  data: TvData,
  keys: KeyPick,
  weight: (s: TvSeries) => number = () => 1
): Map<string, number> {
  const totals = new Map<string, number>()
  for (const s of data) {
    const w = weight(s)
    if (!(w > 0)) continue
    const k = keys(s)
    if (k == null) continue
    for (const key of typeof k === 'string' ? [k] : new Set(k))
      totals.set(key, (totals.get(key) ?? 0) + w)
  }
  return totals
}

// Shows per key: sumBy with weight 1
export const countBy = (data: TvData, keys: KeyPick, n?: number): Bucket<string>[] =>
  sumBy(data, keys, () => 1, n)

// Year-keyed sums (numeric keys, shaped and sorted by year by each caller)
const addTo = (m: Map<number, number>, key: number, w: number) => m.set(key, (m.get(key) ?? 0) + w)

export function uniqueGenres(data: TvData): string[] {
  const set = new Set<string>()
  data.forEach((s) => s.genres.forEach((g) => set.add(g)))
  return Array.from(set).sort()
}

export function genreDistribution(data: TvData): Bucket<string>[] {
  return rank(summarize(data).genres)
}

// 10 one-point bands by the *displayed* (one-decimal) rating, like formatRating and the Shows
// rating filter — so a band's count equals its drill-down list. `min` / `max` = the band as a
// rating filter range (band i → i–i.9, the last one 9–10).
export function ratingBuckets(data: TvData): Bucket<string, { min: number; max: number }>[] {
  const buckets = Array.from({ length: 10 }, (_, i) => ({
    key: `${i}-${i + 1}`,
    value: 0,
    min: i,
    max: i === 9 ? 10 : (i * 10 + 9) / 10, // same division as the displayed rating — no float drift
  }))
  data.forEach((s) => {
    if (s.voteAverage != null) {
      const bucket = buckets[Math.min(Math.floor(displayedRating(s.voteAverage)), 9)]
      if (bucket) bucket.value++ // displayed ratings are 0–10, so always a bucket
    }
  })
  return buckets
}

export function showsByYear(data: TvData): Bucket<number>[] {
  const counts = new Map<number, number>()
  for (const s of data) if (s.firstAirYear != null) addTo(counts, s.firstAirYear, 1)
  return [...counts].map(([key, value]) => ({ key, value })).sort((a, b) => a.key - b.key)
}

export function topByWatchTime(data: TvData, n = 10): TvData {
  return data.toSorted((a, b) => b.totalRuntimeWatched - a.totalRuntimeWatched).slice(0, n)
}

export function statusDistribution(data: TvData): Bucket<string>[] {
  return rank(summarize(data).statuses)
}

// A show counts once per network (countBy dedupes; parseSeriesCsv already does)
export function networkDistribution(data: TvData, n = 10): Bucket<string>[] {
  return rank(summarize(data).networks, n)
}

// `from` / `to` = the decade's first / last year (a Shows years range)
export function watchTimeByDecade(data: TvData): Bucket<string, { from: number; to: number }>[] {
  const totals = new Map<number, number>()
  for (const s of data) {
    if (s.firstAirYear != null && s.totalRuntimeWatched > 0)
      addTo(totals, Math.floor(s.firstAirYear / 10) * 10, s.totalRuntimeWatched)
  }
  return [...totals]
    .map(([decade, mins]) => ({
      key: `${decade}s`,
      value: Math.round(mins / 60),
      from: decade,
      to: decade + 9,
    }))
    .sort((a, b) => a.from - b.from)
}

export function totalEpisodesWatched(data: TvData): number {
  return summarize(data).episodesWatched
}

export function completionRate(data: TvData): number {
  const { totalEpisodes: total, episodesWatched: watched } = summarize(data)
  if (!total) return 0
  return Math.round((watched / total) * 100)
}

// Mean episode runtime (minutes) over shows with a known runtime; null when none is known
export function avgEpisodeRuntime(data: TvData): number | null {
  const { runtimeSum, runtimeCount } = summarize(data)
  return runtimeCount ? Math.round(runtimeSum / runtimeCount) : null
}

// The genre with the most watch time ('–' when nothing is watched); ties → alphabetical — the same
// genre the genre-share insight names (both read summarize().genreMinutes)
export function topGenreByWatchTime(data: TvData): string {
  return rank(summarize(data).genreMinutes, 1)[0]?.key ?? '–'
}

export function watchTimeByYear(data: TvData): Bucket<number>[] {
  const totals = new Map<number, number>()
  for (const s of data) {
    if (s.firstAirYear != null && s.totalRuntimeWatched > 0)
      addTo(totals, s.firstAirYear, s.totalRuntimeWatched)
  }
  return [...totals]
    .map(([key, mins]) => ({ key, value: Math.round(mins / 60) }))
    .sort((a, b) => a.key - b.key)
}

export function completionByGenre(data: TvData): Bucket<string>[] {
  const acc = new Map<string, { watched: number; total: number }>() // CSV-keyed: a Map
  data.forEach((s) => {
    if (!s.totalEpisodes) return
    s.genres.forEach((g) => {
      let t = acc.get(g)
      if (!t) acc.set(g, (t = { watched: 0, total: 0 }))
      t.watched += s.episodesWatched
      t.total += s.totalEpisodes
    })
  })
  return [...acc]
    .filter(([, { total }]) => total > 0)
    .map(([key, { watched, total }]) => ({ key, value: Math.round((watched / total) * 100) }))
    .sort((a, b) => b.value - a.value)
}

export function topActors(data: TvData, n = 10): Bucket<string>[] {
  return rank(summarize(data).actors, n)
}

export function topCreators(data: TvData, n = 10): Bucket<string>[] {
  return rank(summarize(data).creators, n)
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
export function yearBounds(data: TvData): [number, number] | null {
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
export function rankedValues(data: TvData, pick: (s: TvSeries) => readonly string[]): string[] {
  return countBy(data, pick).map((r) => r.key)
}

// Every network in the data, most shows first, then by name
export const uniqueNetworks = (data: TvData): string[] =>
  rank(summarize(data).networks).map((r) => r.key)

// By ISO code (the Shows language filter needs it); `key` = display name for the chart
// Ties by the displayed name (Chinese before English), not the code — before the top-n cut
export function languageDistribution(data: TvData, n = 10): Bucket<string, { code: string }>[] {
  return rank(summarize(data).languages)
    .map(({ key: code, value }) => ({ key: languageName(code), value, code }))
    .sort((a, b) => b.value - a.value || byName(a.key, b.key))
    .slice(0, n)
}

export function ageRatingDistribution(data: TvData): Bucket<string>[] {
  return rank(summarize(data).ageRatings)
}

export function seasonsWatchedDepth(data: TvData): Bucket<string>[] {
  const buckets = [
    { key: '1 season', value: 0 },
    { key: '2 seasons', value: 0 },
    { key: '3 seasons', value: 0 },
    { key: '4+ seasons', value: 0 },
  ]
  data.forEach((s) => {
    const n = s.seasonsWatched.length
    if (n === 0) return
    const bucket = buckets[Math.min(n, 4) - 1]
    if (bucket) bucket.value++
  })
  return buckets
}

// "More like this" weights: genre / keyword overlap are Jaccard (0–1, separate so a show without
// keywords still matches on genres); a shared creator is a stronger signal than a shared network
export const SIMILARITY_WEIGHTS = { genres: 1, keywords: 1, creator: 0.5, network: 0.25 } as const

// Distinct values of `b` also in `a`, and their share of the union (0 when both are empty)
function overlap(
  a: ReadonlySet<string>,
  b: readonly string[]
): { shared: number; jaccard: number } {
  const bs = new Set(b)
  let shared = 0
  for (const v of bs) if (a.has(v)) shared++
  const union = a.size + bs.size - shared
  return { shared, jaccard: union === 0 ? 0 : shared / union }
}

const sharesAny = (a: ReadonlySet<string>, b: readonly string[]) => b.some((v) => a.has(v))

// Why a show was suggested: a creator / network in common, shared distinct genres / keywords
export interface SimilarityReasons {
  creator: boolean
  genres: number
  keywords: number
  network: boolean
}

export interface SimilarShow {
  show: TvSeries
  reasons: SimilarityReasons
}

// Up to n other shows most like `target` (exact-string Set matches — never object keys), each with
// the reasons its score came from. Score 0 → never suggested, so every suggestion has a reason.
// Ties: rating (unknown last), then later CSV row (= more recently watched) first.
export function similarShows(target: TvSeries, data: TvData, n = 6): readonly SimilarShow[] {
  const genres = new Set(target.genres)
  const keywords = new Set(target.keywords)
  const creators = new Set(target.creators)
  const networks = new Set(target.networks)
  const W = SIMILARITY_WEIGHTS
  const scored: { s: TvSeries; reasons: SimilarityReasons; score: number; index: number }[] = []
  data.forEach((s, index) => {
    if (s.tvId === target.tvId) return
    const g = overlap(genres, s.genres)
    const k = overlap(keywords, s.keywords)
    const creator = sharesAny(creators, s.creators)
    const network = sharesAny(networks, s.networks)
    const score =
      W.genres * g.jaccard +
      W.keywords * k.jaccard +
      (creator ? W.creator : 0) +
      (network ? W.network : 0)
    if (score > 0)
      scored.push({
        s,
        reasons: { creator, genres: g.shared, keywords: k.shared, network },
        score,
        index,
      })
  })
  scored.sort(
    (a, b) =>
      b.score - a.score ||
      compareDescNullsLast(a.s.voteAverage, b.s.voteAverage) ||
      b.index - a.index
  )
  return scored.slice(0, n).map((x) => ({ show: x.s, reasons: x.reasons }))
}

// "Same creator · 2 shared genres": the first two reasons that apply, in a fixed order (creator,
// genres, keywords, network — most specific first)
export function similarReasonLabel(r: SimilarityReasons): string {
  return [
    r.creator && 'Same creator',
    r.genres > 0 && countLabel(r.genres, ['shared genre', 'shared genres']),
    r.keywords > 0 && countLabel(r.keywords, ['shared keyword', 'shared keywords']),
    r.network && 'Same network',
  ]
    .filter((x): x is string => typeof x === 'string')
    .slice(0, 2)
    .join(' · ')
}

export interface WatchOrderNeighbors {
  position: number // 1 = first watched
  total: number
  before: TvSeries | null
  after: TvSeries | null
}

// Where a show sits in watch order (CSV row order — later = watched more recently) and the shows
// watched just before / after it. `null` when the id isn't in the data.
export function watchOrderNeighbors(data: TvData, tvId: TvId): WatchOrderNeighbors | null {
  const { byId, view } = getTvIndex(data)
  const show = byId.get(tvId)
  if (!show) return null
  const index = view(show).watchIndex
  return {
    position: index + 1,
    total: data.length,
    before: data[index - 1] ?? null,
    after: data[index + 1] ?? null,
  }
}

export interface LibraryRank {
  rank: number // 1 = highest; equal values share a rank (1, 1, 3)
  of: number // shows with a known value
}

// Where `series` sits in the whole library by `pick` (higher = better). `null` when its own value
// is unknown; other shows' unknown values aren't counted. 0 is a known value (a 0-minute show is
// genuinely last).
export function libraryRank(
  data: TvData,
  series: TvSeries,
  pick: (s: TvSeries) => number | null
): LibraryRank | null {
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
export const isTopTenth = (r: LibraryRank | null): boolean =>
  r != null && r.of >= 10 && r.rank <= Math.ceil(r.of * 0.1)
