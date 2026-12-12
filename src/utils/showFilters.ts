import type { TvSeries, TvData, TvSeriesView } from '../types/series'
import type { Filters, GenreMode, Progress, Range, SortDir, SortKey } from '../types/filters'
import { PROGRESS_LABELS, SORT_OPTIONS } from '../constants/labels'
import {
  compareAscNullsLast,
  compareDescNullsLast,
  recentFirst,
  showName,
  totalsBy,
  uniqueGenres,
  yearBounds,
} from './derive'
import { displayedRating } from './format'
import { getTvIndex } from './tvIndex'
import { progressShare } from './progress'
import { closeMatchScore, normalizeText } from './fuzzy'
import { NO_PERSONAL, isMineFilter, matchesMine, personalEntry } from './personal'
import type { PersonalData } from '../types/personal'

// Pure Shows-list logic: saved-filter validation, search index, stale-value cleanup, filter + sort.
// No React / storage imports — ShowsPage owns state, persistence and memo wiring.

export const DEFAULT_FILTERS: Filters = {
  search: '',
  genres: [],
  statuses: [],
  sortBy: 'recentFirst',
  sortDir: null,
  progress: 'all',
  rating: null,
  years: null,
  languages: [],
  networks: [],
  genreMode: 'all',
  mine: null,
}

export const RATING_SPAN: Range = [0, 10]

// Active filters of the "More filters" panel (its toggle badge). Genre mode counts only while it
// has an effect (a genre is selected).
export function extraFilterCount(f: Filters): number {
  return (
    (f.rating ? 1 : 0) +
    (f.years ? 1 : 0) +
    (f.languages.length ? 1 : 0) +
    (f.networks.length ? 1 : 0) +
    (f.mine ? 1 : 0) +
    (f.genreMode !== DEFAULT_FILTERS.genreMode && f.genres.length ? 1 : 0)
  )
}

// Every active filter (the sort isn't one: Reset / Clear keep it) — the Statistics scope badge
// A search filters only when something is left after normalizing ("&" or "!!" filters nothing),
// so the chip, the count and filterShows agree
export const searchActive = (f: Filters): boolean => normalizeText(f.search) !== ''

export function activeFilterCount(f: Filters): number {
  return (
    (searchActive(f) ? 1 : 0) +
    (f.genres.length ? 1 : 0) +
    (f.statuses.length ? 1 : 0) +
    (f.progress !== DEFAULT_FILTERS.progress ? 1 : 0) +
    extraFilterCount(f)
  )
}

export const hasActiveFilters = (f: Filters): boolean => activeFilterCount(f) > 0

// Every filter back to its default, sort (key + direction) kept (FilterBar Reset, Shows Clear)
export function clearFilters(sortBy: SortKey, sortDir: SortDir | null = null): Filters {
  return { ...DEFAULT_FILTERS, sortBy, sortDir }
}

// ── Sorting ──────────────────────────────────────────────────────────────────────────────────
// Each value-sorted key's value (null = unknown, always listed last) — a new SortKey without an
// accessor fails to compile
// `personal` only matters to myRating (the user's own rating; none given → every value unknown)
export const SORT_VALUE: Record<
  Exclude<SortKey, 'recentFirst' | 'name'>,
  (s: TvSeries, personal?: PersonalData) => number | null
> = {
  voteAverage: (s) => s.voteAverage,
  popularity: (s) => s.popularity,
  firstAirYear: (s) => s.firstAirYear,
  totalRuntimeWatched: (s) => s.totalRuntimeWatched,
  episodesWatched: (s) => s.episodesWatched,
  // Share watched (clamped to [0, 1]); an unknown total (0) has no share — the view's `progress`
  progress: progressShare,
  myRating: (s, personal) =>
    personal ? (personalEntry(personal, s.tvId)?.myRating ?? null) : null,
}

// Newest-watched first, highest value first, A–Z
export const defaultSortDir = (key: SortKey): SortDir => (key === 'name' ? 'asc' : 'desc')
export const effectiveSortDir = (key: SortKey, dir: SortDir | null): SortDir =>
  dir ?? defaultSortDir(key)
// The stored form: the key's default direction is null (omitted from the URL / saves)
export const normalizeSortDir = (key: SortKey, dir: SortDir | null): SortDir | null =>
  dir === defaultSortDir(key) ? null : dir

const SORT_DIRS: readonly SortDir[] = ['asc', 'desc']

const SORT_KEYS: readonly SortKey[] = SORT_OPTIONS.map((o) => o.value)
const PROGRESS_KEYS: readonly Progress[] = ['all', ...(Object.keys(PROGRESS_LABELS) as Progress[])]
const GENRE_MODES: readonly GenreMode[] = ['all', 'any']

const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string')
const oneDecimal = (v: number) => Math.abs(v * 10 - Math.round(v * 10)) < 1e-9

// A validated [min, max]: two finite numbers, min ≤ max; rating within RATING_SPAN with at most one
// decimal, years integers. Anything else → null (inactive), and so is the full rating span.
function parseRange(raw: unknown, kind: 'rating' | 'years'): Range | null {
  if (!Array.isArray(raw) || raw.length !== 2) return null
  const [min, max] = raw as unknown[]
  if (
    typeof min !== 'number' ||
    typeof max !== 'number' ||
    !Number.isFinite(min) ||
    !Number.isFinite(max) ||
    min > max
  )
    return null
  if (kind === 'years') return Number.isInteger(min) && Number.isInteger(max) ? [min, max] : null
  if (min < RATING_SPAN[0] || max > RATING_SPAN[1] || !oneDecimal(min) || !oneDecimal(max))
    return null
  if (min === RATING_SPAN[0] && max === RATING_SPAN[1]) return null
  return [displayedRating(min), displayedRating(max)]
}

// Dashboard Continue Watching: in-progress shows, ordered, then the first n — sorted before the
// slice so "least time left" picks the right shows. Ties (and the default order) by share watched;
// unknown runtime goes last under leastTime. Never mutates.
export type ContinueOrder = 'mostWatched' | 'leastTime'

// Every show Continue Watching could list (before order + limit) — also its "new episodes" count
export const continueCandidates = (data: TvData): TvSeriesView[] =>
  getTvIndex(data).views.filter((v) => v.progressState === 'inProgress')

export function continueWatching(data: TvData, order: ContinueOrder, n: number): TvData {
  // In progress ⇒ totalEpisodes > 0, so progress is never null here
  const byWatched = (a: TvSeriesView, b: TvSeriesView) =>
    compareDescNullsLast(a.progress, b.progress)
  return continueCandidates(data)
    .sort(
      order === 'leastTime'
        ? (a, b) => compareAscNullsLast(a.remainingMinutes, b.remainingMinutes) || byWatched(a, b)
        : byWatched
    )
    .slice(0, n)
    .map((v) => v.show)
}

// Statuses: a string array, deduped, '' (no status) dropped. A stray legacy single `status` string
// (filters written by a tab still on the pre-0.4.155 version after the settings migration) reads
// as that one status
function parseStatuses(f: Record<string, unknown>): readonly string[] {
  const raw = isStringArray(f.statuses)
    ? f.statuses
    : typeof f.status === 'string'
      ? [f.status]
      : DEFAULT_FILTERS.statuses
  return [...new Set(raw)].filter((s) => s !== '')
}

// Type-check each field of an untrusted value (saved settings, URL params) — a corrupt field
// falls back to its default (mirrors themes.ts parseThemePreference). Values absent from the
// current data (removed genre/status/language/network) are dropped separately by sanitizeFilters
// once data loads.
export function parseFilters(raw: unknown): Filters {
  if (!raw || typeof raw !== 'object') return DEFAULT_FILTERS
  const f = raw as Record<string, unknown>
  const sortBy = SORT_KEYS.includes(f.sortBy as SortKey)
    ? (f.sortBy as SortKey)
    : DEFAULT_FILTERS.sortBy
  return {
    search: typeof f.search === 'string' ? f.search : DEFAULT_FILTERS.search,
    // Deduped (first occurrence kept): ?genre=Drama&genre=Drama is one selection
    genres: isStringArray(f.genres) ? [...new Set(f.genres)] : DEFAULT_FILTERS.genres,
    statuses: parseStatuses(f),
    sortBy,
    // Missing in filters saved before the direction toggle → the key's default
    sortDir: SORT_DIRS.includes(f.sortDir as SortDir)
      ? normalizeSortDir(sortBy, f.sortDir as SortDir)
      : DEFAULT_FILTERS.sortDir,
    // Missing in filters saved before v0.4.34 → all
    progress: PROGRESS_KEYS.includes(f.progress as Progress)
      ? (f.progress as Progress)
      : DEFAULT_FILTERS.progress,
    // Missing in filters saved before the "More filters" panel → inactive / default
    rating: parseRange(f.rating, 'rating'),
    years: parseRange(f.years, 'years'),
    languages: isStringArray(f.languages) ? [...new Set(f.languages)] : DEFAULT_FILTERS.languages,
    networks: isStringArray(f.networks) ? [...new Set(f.networks)] : DEFAULT_FILTERS.networks,
    genreMode: GENRE_MODES.includes(f.genreMode as GenreMode)
      ? (f.genreMode as GenreMode)
      : DEFAULT_FILTERS.genreMode,
    // Missing in filters saved before personal data → inactive
    mine: isMineFilter(f.mine) ? f.mine : DEFAULT_FILTERS.mine,
  }
}

// ── URL codec ────────────────────────────────────────────────────────────────────────────────
// Shows view state in the query string: q, genre (repeated, selection order), status (repeated,
// selection order), progress,
// rating / years (`min-max`), lang / network (repeated), genreMode (only `any`), sort, dir (only
// when not the sort's default), page, size.
// Defaults are omitted, so the unfiltered first page is plain /shows. Values only ever reach
// React state / text (never an href).

export const DEFAULT_PAGE_SIZE = 24
export const PAGE_SIZE_OPTIONS: readonly [number, ...number[]] = [12, 24, 48, 96]
// `size=all`: every matching show on one page (the grid windows its cards)
export const PAGE_SIZE_ALL = 'all'
export type PageSize = number | typeof PAGE_SIZE_ALL

const FILTER_PARAMS = [
  'q',
  'genre',
  'status',
  'progress',
  'sort',
  'dir',
  'rating',
  'years',
  'lang',
  'network',
  'genreMode',
  'mine',
] as const
// Every Shows param (the Shows / Statistics codecs in routes/search.ts own these keys)
export const SHOW_PARAMS: readonly string[] = [...FILTER_PARAMS, 'page', 'size']

// `8-10`, `7.5-9`, `1990-1999` → [min, max] for parseRange to validate; anything else (`5`, `a-b`,
// `-1-11`, `1e1-2`) → null. Plain decimals only: no sign, exponent or spaces.
const RANGE_PARAM = /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/
function rangeParam(raw: string | null): [number, number] | null {
  const m = raw == null ? null : RANGE_PARAM.exec(raw)
  return m ? [Number(m[1]), Number(m[2])] : null
}

// Filters from the URL, validated like saved filters (parseFilters); null when no filter param is
// present — the caller then seeds from saved filters
export function filtersFromParams(params: URLSearchParams): Filters | null {
  if (!FILTER_PARAMS.some((k) => params.has(k))) return null
  return parseFilters({
    search: params.get('q') ?? DEFAULT_FILTERS.search,
    genres: params.getAll('genre'),
    // Repeated, selection order — an old single `?status=Ended` link reads as one value
    statuses: params.getAll('status'),
    progress: params.get('progress') ?? DEFAULT_FILTERS.progress,
    sortBy: params.get('sort') ?? DEFAULT_FILTERS.sortBy,
    sortDir: params.get('dir'),
    rating: rangeParam(params.get('rating')),
    years: rangeParam(params.get('years')),
    languages: params.getAll('lang'),
    networks: params.getAll('network'),
    genreMode: params.get('genreMode') ?? DEFAULT_FILTERS.genreMode,
    mine: params.get('mine'),
  })
}

const POSITIVE_INT = /^[1-9]\d*$/

// Canonical positive integer, else page 1 ('0', '-1', '1.5', 'abc', '01' → 1)
export function parsePage(raw: string | null): number {
  return raw != null && POSITIVE_INT.test(raw) ? Number(raw) : 1
}

// One of PAGE_SIZE_OPTIONS or 'all', else the default
export function parsePageSize(raw: string | null): PageSize {
  if (raw === PAGE_SIZE_ALL) return PAGE_SIZE_ALL
  const n = raw != null && POSITIVE_INT.test(raw) ? Number(raw) : NaN
  return PAGE_SIZE_OPTIONS.includes(n) ? n : DEFAULT_PAGE_SIZE
}

// The Shows params for a view, defaults omitted; `size=all` never carries a page
export function filtersToParams(filters: Filters, page: number, size: PageSize): URLSearchParams {
  const p = new URLSearchParams()
  if (filters.search) p.set('q', filters.search)
  for (const g of filters.genres) p.append('genre', g)
  if (filters.genreMode !== DEFAULT_FILTERS.genreMode) p.set('genreMode', filters.genreMode)
  for (const s of filters.statuses) p.append('status', s)
  if (filters.progress !== DEFAULT_FILTERS.progress) p.set('progress', filters.progress)
  if (filters.rating) p.set('rating', filters.rating.join('-'))
  if (filters.years) p.set('years', filters.years.join('-'))
  for (const l of filters.languages) p.append('lang', l)
  for (const n of filters.networks) p.append('network', n)
  if (filters.mine) p.set('mine', filters.mine)
  if (filters.sortBy !== DEFAULT_FILTERS.sortBy) p.set('sort', filters.sortBy)
  if (filters.sortDir) p.set('dir', filters.sortDir)
  if (page > 1 && size !== PAGE_SIZE_ALL) p.set('page', String(page))
  if (size !== DEFAULT_PAGE_SIZE) p.set('size', String(size))
  return p
}

// `current` with the params named in `keys` replaced by `ours` — other params (e.g. ?theme=) are
// kept, first. The one "keep foreign params" rule (Shows here; every page codec: routes/search.ts)
export function replaceParams(
  keys: readonly string[],
  current: URLSearchParams,
  ours: URLSearchParams
): URLSearchParams {
  const next = new URLSearchParams()
  current.forEach((v, k) => {
    if (!keys.includes(k)) next.append(k, v)
  })
  ours.forEach((v, k) => next.append(k, v))
  return next
}

// `current` with its Shows params replaced by `ours`
export const withShowParams = (current: URLSearchParams, ours: URLSearchParams): URLSearchParams =>
  replaceParams(SHOW_PARAMS, current, ours)

// Shows Grid / Table view — a saved preference (`showsView`), not part of the URL; anything but a
// known view (missing, corrupt, inherited key) → grid
export type ShowsView = 'grid' | 'table'
export function parseShowsView(raw: unknown): ShowsView {
  return raw === 'table' ? 'table' : 'grid'
}

// ── Statistics scope ─────────────────────────────────────────────────────────────────────────
// The subset of Filters Statistics can be scoped by — same params and meaning as on Shows, kept in
// the /stats URL only (never saved). Other Shows params on /stats are ignored.
export type Scope = Pick<Filters, 'genres' | 'genreMode' | 'statuses' | 'progress' | 'years'>
export const pickScope = (f: Filters): Scope => ({
  genres: f.genres,
  genreMode: f.genreMode,
  statuses: f.statuses,
  progress: f.progress,
  years: f.years,
})

export const DEFAULT_SCOPE: Scope = pickScope(DEFAULT_FILTERS)

// Scope as full Filters (everything else default) — for filterShows / sanitizeFilters / the codec
export const scopeFilters = (scope: Scope): Filters => ({ ...DEFAULT_FILTERS, ...scope })

export function scopeFromParams(params: URLSearchParams): Scope {
  const f = filtersFromParams(params)
  return f ? pickScope(f) : DEFAULT_SCOPE
}

// The scope's params, defaults omitted (an inactive scope → no params)
export function scopeToParams(scope: Scope): URLSearchParams {
  return filtersToParams(scopeFilters(scope), 1, DEFAULT_PAGE_SIZE)
}

export function isScopeActive(scope: Scope): boolean {
  return hasActiveFilters(scopeFilters(scope))
}

// Per-row normalized search text — the shared per-data index (tvIndex.ts), so a keystroke doesn't
// re-normalize every row and Shows doesn't rebuild it on every mount
export function buildSearchIndex(data: TvData): ReadonlyMap<TvSeries, string> {
  return getTvIndex(data).search
}

export interface FilterSets {
  genres: ReadonlySet<string>
  statuses: ReadonlySet<string>
  languages: ReadonlySet<string>
  networks: ReadonlySet<string>
  // Known first-air year span, null when no year is known
  years: Range | null
}

// Values present in the data, built once per data
export function buildFilterSets(data: TvData): FilterSets {
  return {
    genres: new Set(uniqueGenres(data)),
    statuses: new Set(data.map((s) => s.status)),
    languages: new Set(data.flatMap((s) => (s.language != null ? [s.language] : []))),
    networks: new Set(data.flatMap((s) => s.networks)),
    years: yearBounds(data),
  }
}

// A year range clamped to the library span; null once it covers the whole span (or there's no
// known year / no overlap — nothing left to narrow to)
function clampYears(years: Range | null, span: Range | null): Range | null {
  if (!years || !span) return null
  const min = Math.max(years[0], span[0])
  const max = Math.min(years[1], span[1])
  if (min > max || (min === span[0] && max === span[1])) return null
  return min === years[0] && max === years[1] ? years : [min, max]
}

// Drop saved genre / status / language / network values (each one individually) that no longer exist in the data and clamp
// the year range to the library span. Returns the same object when nothing changes (memos /
// useDeferredValue don't churn), and leaves filters untouched while there's no data (empty sets)
// so saved values survive the loading phase.
export function sanitizeFilters(filters: Filters, sets: FilterSets): Filters {
  // Every row has a status (possibly ''), so no statuses = no data
  if (!sets.statuses.size) return filters
  const genres = filters.genres.filter((g) => sets.genres.has(g))
  const statuses = filters.statuses.filter((s) => sets.statuses.has(s))
  const languages = filters.languages.filter((l) => sets.languages.has(l))
  const networks = filters.networks.filter((n) => sets.networks.has(n))
  const years = clampYears(filters.years, sets.years)
  const same =
    genres.length === filters.genres.length &&
    statuses.length === filters.statuses.length &&
    languages.length === filters.languages.length &&
    networks.length === filters.networks.length &&
    years === filters.years
  return same ? filters : { ...filters, genres, statuses, languages, networks, years }
}

// The filter steps only — search → genres (every / any per genreMode) → status → progress →
// rating → years → language → network → mine. Keeps the input order (CSV = watch order, so Statistics'
// order-sensitive helpers see a scoped subset in file order). An active range excludes unknown
// values. Never mutates `data`. `index` is only needed for a search (built on the fly without it);
// `personal` only for the Mine filter (none given = nothing marked: Not dropped keeps every show,
// the other values match none).
export function filterShows(
  data: TvData,
  filters: Filters,
  index?: ReadonlyMap<TvSeries, string>,
  personal: PersonalData = NO_PERSONAL
): TvData {
  let result = data

  // Same normalizeText as the index (and the suggestions): "pokemon" finds Pokémon. A query that
  // normalizes to nothing (only punctuation) filters nothing, like a blank one
  const q = normalizeText(filters.search)
  if (q) {
    const idx = index ?? buildSearchIndex(data)
    result = result.filter((s) => idx.get(s)?.includes(q))
  }

  if (filters.genres.length) {
    const match = filters.genreMode === 'any' ? 'some' : 'every'
    result = result.filter((s) => filters.genres[match]((g) => s.genres.includes(g)))
  }

  if (filters.statuses.length) {
    const statuses = new Set(filters.statuses)
    result = result.filter((s) => statuses.has(s.status))
  }

  if (filters.progress !== 'all') {
    const { view } = getTvIndex(data)
    result = result.filter((s) => view(s).progressState === filters.progress)
  }

  const { rating, years } = filters
  if (rating) {
    result = result.filter((s) => {
      if (s.voteAverage == null) return false
      const v = displayedRating(s.voteAverage)
      return v >= rating[0] && v <= rating[1]
    })
  }

  if (years) {
    result = result.filter(
      (s) => s.firstAirYear != null && s.firstAirYear >= years[0] && s.firstAirYear <= years[1]
    )
  }

  if (filters.languages.length) {
    const langs = new Set(filters.languages)
    result = result.filter((s) => s.language != null && langs.has(s.language))
  }

  if (filters.networks.length) {
    const nets = new Set(filters.networks)
    result = result.filter((s) => s.networks.some((n) => nets.has(n)))
  }

  const { mine } = filters
  if (mine) result = result.filter((s) => matchesMine(personal, s, mine))

  return result
}

// ── Facet counts ─────────────────────────────────────────────────────────────────────────────
// How many shows each genre / status / language / network option would leave in the list, given
// every other active filter (FilterBar's option counts). Each facet re-runs filterShows with its
// own selection cleared, so a count always agrees with the list it predicts (a facet with nothing
// selected reuses the full result). Genres follow the match mode: All → a show counts for g when it
// has every selected genre and g, i.e. counted over the result itself; Any → when it has g. A show
// counts once per network / genre. Options absent from a map count 0.
export interface FacetCounts {
  genres: ReadonlyMap<string, number>
  statuses: ReadonlyMap<string, number>
  languages: ReadonlyMap<string, number>
  networks: ReadonlyMap<string, number>
}

export function facetCounts(
  data: TvData,
  filters: Filters,
  index?: ReadonlyMap<TvSeries, string>,
  personal?: PersonalData
): FacetCounts {
  const all = filterShows(data, filters, index, personal)
  // The list with one facet cleared — the full result when that facet has nothing selected
  const without = (facet: 'genres' | 'statuses' | 'languages' | 'networks') =>
    filters[facet].length ? filterShows(data, { ...filters, [facet]: [] }, index, personal) : all
  return {
    genres: totalsBy(filters.genreMode === 'all' ? all : without('genres'), (s) => s.genres),
    statuses: totalsBy(without('statuses'), (s) => s.status),
    languages: totalsBy(without('languages'), (s) => s.language),
    networks: totalsBy(without('networks'), (s) => s.networks),
  }
}

// Sort in the chosen direction: unknown values last either way, ties in input order (stable sort);
// recentFirst desc = reversed input, asc = input order. Never mutates `list`.
// Always a fresh array the caller owns (sorting it in place is fine)
function sortShows(list: TvData, filters: Filters, personal?: PersonalData): TvSeries[] {
  const key = filters.sortBy
  const dir = effectiveSortDir(key, filters.sortDir)
  if (key === 'recentFirst') return dir === 'desc' ? recentFirst(list) : [...list]
  if (key === 'name') {
    const sign = dir === 'asc' ? 1 : -1
    return list.toSorted((a, b) => sign * showName(a).localeCompare(showName(b))) // as displayed (blank → Untitled show)
  }
  const value = SORT_VALUE[key]
  const compare = dir === 'asc' ? compareAscNullsLast : compareDescNullsLast
  return list.toSorted((a, b) => compare(value(a, personal), value(b, personal)))
}

export interface ShowsResult {
  shows: TvData
  // true = nothing matched the search exactly, so `shows` are close matches (typo-tolerant)
  fuzzy: boolean
}

// filterShows, then sortShows (input = CSV order, so ties keep it). When a search finds nothing
// with every filter applied (v0.4.116), the other filters still apply and the search falls back to
// close matches (closeMatchScore over each show's words): closest first, the chosen sort breaking
// ties. Any exact match → exact matches only, as before. Never mutates `data`.
export function filterAndSortShows(
  data: TvData,
  filters: Filters,
  index: ReadonlyMap<TvSeries, string>,
  personal?: PersonalData
): ShowsResult {
  const exact = filterShows(data, filters, index, personal)
  const q = normalizeText(filters.search)
  if (exact.length > 0 || !q) return { shows: sortShows(exact, filters, personal), fuzzy: false }
  const words = getTvIndex(data).searchWords
  const queryWords = q.split(' ')
  const scored: { s: TvSeries; score: number }[] = []
  for (const s of filterShows(data, { ...filters, search: '' }, index, personal)) {
    const score = closeMatchScore(queryWords, words.get(s) ?? [])
    if (score != null) scored.push({ s, score })
  }
  if (scored.length === 0) return { shows: [], fuzzy: false }
  const scoreOf = new Map(scored.map((m) => [m.s, m.score]))
  const shows = sortShows(
    scored.map((m) => m.s),
    filters,
    personal
  ).sort((a, b) => (scoreOf.get(a) ?? 0) - (scoreOf.get(b) ?? 0)) // every listed show is scored
  return { shows, fuzzy: true }
}
