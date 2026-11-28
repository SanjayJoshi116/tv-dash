## Context

After `add-stats-url-and-drill-down`, `StatisticsPage` reads `tab` from the URL and handles `onDrill`; `ChartsSection` / `StatsBar` are `memo`ized and memoize every derive call on `data`. `showFilters.ts` has `Filters`, `parseFilters`, `filtersFromParams`, `sanitizeFilters`, `filterAndSortShows`.

## Goals / Non-Goals

**Goals:** reuse the Shows pipeline (one meaning per param); recompute charts only when the scope changes.

**Non-Goals:** search / rating / language / network in the scope (kept small on purpose — the row must fit above the tabs on mobile); saving the scope; comparing two scopes side by side.

## Decisions

- **`Scope` = `Pick<Filters, 'genres' | 'genreMode' | 'status' | 'progress' | 'years'>`.** Parsed with the same codec (`scopeFromParams(params)` = `filtersFromParams` → pick); other Shows params on `/stats` are ignored and removed by the correction pass.
- **Subset keeps CSV order:** order-sensitive helpers (watch order = row order) must see the subset in file order, so `filterAndSortShows` is split: new `filterShows(data, filters, index)` (filter step only) in `showFilters.ts`, which `filterAndSortShows` calls before sorting. Statistics uses `filterShows` (whole `data` when the scope is inactive). Memoized on the scope param string, so identity is stable and chart memos hit.
- **`StatsScopeBar`** (component, props: `data`, `scope`, `onChange`, `inScope`): genre multi-select + mode `Segmented`, status select, progress select, year range slider; ids `stats-scope-genre`, `stats-scope-genre-mode`, `stats-scope-status`, `stats-scope-progress`, `stats-scope-years`. Collapsed into one "Scope" button + `Popover`/`Drawer` below `md`. Options come from the whole library (not the subset) so the user can widen a scope.
- **Drill-down merge:** `onDrill(target)` → `showsLink({ ...scope, ...target.link })`; when the target sets the same field (genre bar while scoped to genres), the target replaces it — the clicked element is the more specific intent; for `years`, intersect scope and target ranges.
- **Empty scope:** `Empty` + "Clear scope" button inline in the page (CLAUDE.md: no shared EmptyState).

## Risks / Trade-offs

- [Charts on tiny subsets look odd (one bar)] → acceptable; the count line explains it.
- [Genre-bar drill-down inside a genre scope replacing vs intersecting] → replace chosen and stated in design; intersecting would often give the scope genre twice.
- [StatsBar tiles that compare to the library (e.g. completion %)] → they describe the subset; label unchanged; the count line makes the context explicit.
