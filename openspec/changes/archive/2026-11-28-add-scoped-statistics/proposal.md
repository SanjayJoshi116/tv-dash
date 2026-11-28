## Why

Statistics always describes the whole library. Questions like "what are my Crime shows rated?", "which networks do my unfinished shows come from?" or "how do my 2010s shows break down?" need the same charts over a subset. The filter model and pure `filterAndSortShows` already exist, so scoping is mostly wiring. `IDEAS.md` → Pages P2 ("Scoped statistics").

## What Changes

- A compact scope row on Statistics: genres (with All / Any mode), status, progress and first-air-year range. The stats tiles and all charts reflect only the shows in scope; a summary reads "Statistics for 26 of 159 shows" with a Clear action.
- The scope is in the URL (same parameter names as Shows) so scoped views are shareable and survive reload / Back. It is not saved between visits — plain `/stats` is always the whole library.
- Drill-down from a scoped chart combines the scope with the clicked element (scope Crime + click 1990s → Crime shows from the 1990s).
- A scope with no shows shows an empty state with Clear, instead of 14 empty charts.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `stats-navigation`: adds scope requirements (scope in URL, combined drill-down, empty scope).

## Impact

- `src/pages/StatisticsPage.tsx` (scope from `useSearchParams`, `filterAndSortShows` subset → `StatsBar` / `ChartsSection`), new `src/components/StatsScopeBar.tsx` (props-driven controls, ids per the form-field rule), `src/utils/showFilters.ts` (codec reused; `scopeFromParams` picks the scope subset of `Filters`), `src/utils/showsLink.ts` (merge a base scope).
- No new dependencies; charts already memoize on `data` identity — the subset is memoized on the scope string.
- Depends on `add-stats-url-and-drill-down`.
- Docs: `CLAUDE.md`, `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README.
