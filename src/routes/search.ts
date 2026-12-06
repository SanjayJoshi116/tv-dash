import type { Filters } from '../types/filters'
import {
  DEFAULT_FILTERS,
  DEFAULT_PAGE_SIZE,
  SHOW_PARAMS,
  filtersFromParams,
  filtersToParams,
  parsePage,
  parsePageSize,
  scopeFromParams,
  scopeToParams,
  replaceParams,
  DEFAULT_SCOPE,
  type PageSize,
  type Scope,
} from '../utils/showFilters'
import { DEFAULT_CHART_TAB, isChartTab, type ChartTab } from '../utils/chartTabs'
import { pathOf } from './matchPage'
import type { ShowsTo, StatsTo } from './paths'

// Typed search params per page: one codec per page with URL state. parse reads (never throws;
// bad values → defaults, as the pages did), write is the one canonical writer (defaults omitted,
// keys in one order). Links with page state come only from pageLink() — never a hand-built query.
// Foreign params (?theme=) are the page's business: withPageParams keeps them.

export interface Codec<S> {
  defaults: S
  // The params this codec owns (anything else in the URL is foreign and kept)
  keys: readonly string[]
  parse(params: URLSearchParams): S
  write(state: S): URLSearchParams
}

// ── Shows: filters, page, size (showFilters.ts' codec) ──────────────────────────────────────
export interface ShowsSearch {
  // null = no filter param in the URL (ShowsPage then seeds from saved filters); written as defaults
  filters: Filters | null
  page: number
  size: PageSize
}

const showsCodec: Codec<ShowsSearch> = {
  defaults: { filters: null, page: 1, size: DEFAULT_PAGE_SIZE },
  keys: SHOW_PARAMS,
  parse: (p) => ({
    filters: filtersFromParams(p),
    page: parsePage(p.get('page')),
    size: parsePageSize(p.get('size')),
  }),
  write: (s) => filtersToParams(s.filters ?? DEFAULT_FILTERS, s.page, s.size),
}

// ── Statistics: scope (Shows param names) + chart tab ───────────────────────────────────────
export interface StatsSearch {
  scope: Scope
  tab: ChartTab
}

const TAB_PARAM = 'tab'

const statsCodec: Codec<StatsSearch> = {
  defaults: { scope: DEFAULT_SCOPE, tab: DEFAULT_CHART_TAB },
  // Every Shows key: other Shows params on /stats (q, sort, page, …) are dropped, as before
  keys: [...SHOW_PARAMS, TAB_PARAM],
  parse: (p) => {
    const raw = p.get(TAB_PARAM)
    return { scope: scopeFromParams(p), tab: isChartTab(raw) ? raw : DEFAULT_CHART_TAB }
  },
  // Scope params first, then the tab (omitted for Overview)
  write: (s) => {
    const p = scopeToParams(s.scope)
    if (s.tab !== DEFAULT_CHART_TAB) p.set(TAB_PARAM, s.tab)
    return p
  },
}

type SearchOf = { shows: ShowsSearch; statistics: StatsSearch }
export type LinkPage = keyof SearchOf
type ToOf = { shows: ShowsTo; statistics: StatsTo }

// Typed per key, so SEARCH_CODECS[page] is Codec<SearchOf[K]> for a generic page (no cast)
export const SEARCH_CODECS: { readonly [K in LinkPage]: Codec<SearchOf[K]> } = {
  shows: showsCodec,
  statistics: statsCodec,
}
type PathOfLink = { [K in LinkPage]: ReturnType<typeof pathOf<K>> }

// `current` with the codec's params replaced by `ours`; foreign params (?theme=) kept, first
export function withPageParams(
  page: LinkPage,
  current: URLSearchParams,
  ours: URLSearchParams
): URLSearchParams {
  return replaceParams(SEARCH_CODECS[page].keys, current, ours)
}

// The one maker of a page URL with a query: `{ pathname, search: '?…' }` (branded), or the bare
// path when every value is the default. Missing state fields take the codec's defaults.
export function pageLink<K extends LinkPage>(
  page: K,
  state: Partial<SearchOf[K]> = {}
): ToOf[K] | PathOfLink[K] {
  const codec = SEARCH_CODECS[page]
  const query = codec.write({ ...codec.defaults, ...state }).toString()
  const pathname = pathOf(page)
  return (query ? { pathname, search: `?${query}` } : pathname) as ToOf[K] | PathOfLink[K]
}

// showsLink's form (the second, and last, maker of a ShowsTo): always `{ pathname, search }`, even
// with no params (`?`) — its exact output before pageLink existed, kept byte-for-byte
export function showsTo(params: URLSearchParams): ShowsTo {
  return { pathname: pathOf('shows'), search: `?${params.toString()}` } as ShowsTo
}
