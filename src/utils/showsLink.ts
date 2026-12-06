import type { ShowsTo } from '../routes/paths'
import type { Filters, Progress, Range } from '../types/filters'
import type { MineFilter } from '../types/personal'
import { DEFAULT_FILTERS, DEFAULT_PAGE_SIZE, scopeFilters, type Scope } from './showFilters'
import { SEARCH_CODECS, showsTo } from '../routes/search'

// A link to the Shows list filtered by exactly one value (genre, status, network, language, search
// text, progress, first-air-year or rating range) — optionally inside a Statistics scope (`scope`):
// the value is added to the scope; a genre joins the scope's genres (see withGenre), a field both
// set (status, progress) takes the value — the clicked element is the more specific intent — and
// year ranges intersect.
//
// This is the one documented exception to "never build an href from a CSV field" (CLAUDE.md):
// the pathname is the literal '/shows' and the value only ever goes, percent-encoded by
// URLSearchParams, into the query string — so the rendered href is always `<base>/shows?…`
// (React Router adds the basename). A value like `javascript:alert(1)`, `//evil.example` or
// `a&genre=b#x` can't become a scheme, host, path, extra param or fragment; Shows reads it back
// as the same literal text. Param names come from the Shows codec (routes/search.ts), so they
// can't drift.
export type ShowsLinkInput = {
  // One status (a one-click link); written as a single `status` param
  status?: string
  genre?: string
  network?: string
  // ISO code (TvSeries.language)
  language?: string
  q?: string
  // One of three literals (personal-data filter) — never CSV text
  mine?: MineFilter
  progress?: Exclude<Progress, 'all'>
  // Numbers only (from the data's own years / rating bands); validated again when Shows reads them
  years?: Range
  rating?: Range
}

// Overlap of two year ranges; when they don't overlap (can't happen for an element of a scoped
// chart) the clicked range wins, never a reversed range that Shows would read as "no filter"
function intersect(a: Range | null, b: Range | undefined): Range | null {
  if (!b) return a
  if (!a) return b
  const min = Math.max(a[0], b[0])
  const max = Math.min(a[1], b[1])
  return min <= max ? [min, max] : b
}

// A clicked genre inside the scope's genres. All mode: added to them (shows in the scope that also
// have it — exactly the count the chart showed). Any mode: a genre already listed narrows to
// itself (every show with it is in scope); any other can't be expressed as one genre filter
// (G AND (A OR B)), so it falls back to the clicked genre alone — the one drill-down that lists
// more than its count.
function withGenre(base: Filters, genre: string): Pick<Filters, 'genres' | 'genreMode'> {
  if (base.genreMode === 'all') {
    return {
      genres: base.genres.includes(genre) ? base.genres : [...base.genres, genre],
      genreMode: 'all',
    }
  }
  return { genres: [genre], genreMode: DEFAULT_FILTERS.genreMode }
}

export function showsLink(filter: ShowsLinkInput, scope?: Scope): ShowsTo {
  const base: Filters = scope ? scopeFilters(scope) : DEFAULT_FILTERS
  const filters: Filters = {
    ...base,
    ...(filter.genre != null ? withGenre(base, filter.genre) : {}),
    languages: filter.language != null ? [filter.language] : base.languages,
    years: intersect(base.years, filter.years),
    rating: filter.rating ?? base.rating,
    networks: filter.network != null ? [filter.network] : base.networks,
    search: filter.q ?? base.search,
    statuses: filter.status != null ? [filter.status] : base.statuses,
    progress: filter.progress ?? base.progress,
    mine: filter.mine ?? base.mine,
  }
  // The Shows codec's canonical writer (routes/search.ts); always the `?…` form, as before
  return showsTo(SEARCH_CODECS.shows.write({ filters, page: 1, size: DEFAULT_PAGE_SIZE }))
}
