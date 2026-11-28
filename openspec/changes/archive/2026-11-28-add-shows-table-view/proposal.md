## Why

The poster grid is good for browsing but slow for comparing: on desktop, scanning ratings, years, progress and watch time across 159 shows means reading card after card. The sort menu also only sorts one way (descending, or A–Z), so "oldest first" or "lowest rated" is impossible. `IDEAS.md` → Pages P2 ("Table view on Shows").

## What Changes

- Shows gets a Grid / Table view toggle; the choice is saved and restored on the next visit.
- Table view: one row per show with a small poster, name, first-air year, rating (tier-colored badge), progress (episodes + %), watch time, status and genres. The name opens Show Detail. Clicking a sortable column header sorts by it; clicking again flips the direction.
- New sort direction (ascending / descending) for every sort, available in both views: a direction toggle next to the sort menu, in the URL (`dir=asc`) and saved with the filters. Unknown values always sort last in either direction.
- New sort keys usable in both views: progress (% watched) and episodes watched.
- Same filters, pagination and URL state in both views.

## Capabilities

### New Capabilities
- `shows-table-view`: table view contents, view toggle persistence, column sorting.

### Modified Capabilities
- `shows-filters`: sort direction and the new sort keys (requirement added).
- `shows-url-state`: the URL carries the sort direction.

## Impact

- `src/types/filters.ts` (`SortDir`, `Filters.sortDir`, new `SortKey`s — `progress` is derived, so `SortKey` widens beyond `NumericSortKey`), `src/constants/ui.ts` (`SORT_LABELS`), `src/utils/showFilters.ts` (direction-aware comparators with nulls last, codec, `parseFilters`), `src/components/FilterBar.tsx` (direction toggle `id="shows-sort-dir"`), new `src/components/ShowTable.tsx` (antd `Table`, memo), `src/pages/ShowsPage.tsx` (view toggle `id="shows-view"`, `saveSetting('showsView', …)` type-checked on load).
- No new dependencies. Table keeps "100% inline styles"; horizontal overflow scrolls inside the table, never the page.
- Docs: `CLAUDE.md` (Shared Constants sort section, Form fields, React.memo list, Tests), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README.
