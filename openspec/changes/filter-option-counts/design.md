## Context

`FilterBar` builds the four option lists from the whole library (`uniqueGenres`, `sortStatuses`, the language set, `uniqueNetworks`) and has no access to the search index or personal marks; `ShowsPage` has both and already runs `filterAndSortShows` on `deferredFilters`. `filterShows` (`utils/showFilters.ts`) is the single pure filter pipeline. The real library is ~161 shows, the demo ~151.

## Goals / Non-Goals

**Goals:** one pure helper computing all four facets' counts from the same pipeline as the list, so a count can never disagree with the list it predicts.

**Non-Goals:** counts in `StatsScopeBar` (it can reuse the helper later); counts for Progress / Mine / ranges; reordering or hiding options.

## Decisions

- **`facetCounts(data, filters, index, personal)` in `utils/showFilters.ts`** returns `{ genres, statuses, languages, networks }`, each a `ReadonlyMap<string, number>` (CSV-keyed runtime maps are `Map`s). Per facet: `filterShows(data, { ...filters, <facet>: [] }, index, personal)`, then `countBy` over the facet's values (`networks` / `genres` flatten per show). Reusing `filterShows` (vs a hand-written predicate per facet) keeps search normalization, ranges and Mine identical to the list. Four passes over a few hundred rows are cheap; memoized on `deferredFilters` like the list.
- **Genre in All mode:** the base set is `filterShows` with genres cleared, then a show counts for genre `g` when it has every selected genre and `g` (one pass: filter the base set to "has all selected", then `countBy` genres). Any mode: count over the base set directly. Matches the spec's two scenarios; a selected genre in All mode shows the current result count.
- **Computed in `ShowsPage`, passed as `counts?: FacetCounts | null`** to `FilterBar` (vs giving `FilterBar` the index and marks): pages read contexts, components get props. `null` while `partial` or when the result is fuzzy (`closeMatches`) — exact counts would all be 0 next to a list of close matches.
- **Rendering:** `optionRender` on the four Selects (already used in `ThemeToggle`) shows `<label> · <formatCount(n)>`; the option `label` stays the plain name, so chips and the a11y list read as today. A 0 option renders as antd `Typography.Text type="secondary"` (token-driven through `ConfigProvider`; `Theme` has no muted-text field and none is added); never `disabled` (a user may still want the empty combination, and a selected option must stay removable).

## Risks / Trade-offs

- [Counts lag one render behind typing] → they use `deferredFilters`, the same value the list uses, so count and list always agree.
- [Mine filter without notes loaded] → `personal` is the same marks object the list uses; counts follow it.
- [Wide labels on phones] → counts are short (`· 42`); the drawer's Selects are full width.
