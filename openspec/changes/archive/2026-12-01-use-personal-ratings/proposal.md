## Why

Personal ratings exist since v0.4.71, but they only show on a show's own page: you can't sort the library by what *you* thought, see how your taste compares with TMDB's, or take your marks with you when exporting the list. First of five sequential changes from `IDEAS.md` → Context; covers P2 "Use your own rating" and P3 "Export personal data with the shows".

## What Changes

- Shows: a **My rating** sort (menu, table header, `?sort=myRating`; unrated shows last in both directions) and a **My rating** column in the table view.
- Statistics, Ratings tab: a **Your rating vs TMDB** chart (one dot per show you rated; click → the show) with a table view, and a **Where you disagree most** list (the five largest gaps, each linked to its show). Both follow the Statistics scope; hidden when you've rated nothing in scope (empty state).
- Shows export: **Export CSV** gets a second option, **Export CSV with my notes**, adding Favorite / My Rating / Dropped / Notes columns after the standard ones. The file still opens in the dashboard (the extra columns are ignored); formula-like notes are guarded like every other text cell.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `personal-data`: own ratings become sortable, charted and exportable with the show list.

## Impact

- `src/types/filters.ts` (`SortKey` + `myRating`), `src/utils/showFilters.ts` (`SORT_VALUE` accessors take the personal entries; `filterAndSortShows` already receives them), `src/constants/ui.ts` (`SORT_LABELS`), `src/components/ShowTable.tsx`, `src/pages/ShowsPage.tsx` (personal entries passed while sorting by it), `src/components/FilterBar.tsx` (export menu).
- Charts: `chartCount.ts` (`CHART_IDS` + `myRating`, `disagreement`), `chartRows.ts` / `chartTable.tsx` (rows from the personal entries via `ChartContext`), `StatisticsPage.tsx` (reads `usePersonal()`), `utils/exportData.ts` (`toSeriesCsv(rows, personal?)`).
- Tests: `showFilters.test.ts`, `exportData.test.ts`, `chartTable.test.tsx`, new `personalStats` tests; e2e `personal.spec.ts`, `export.spec.ts`.
- Docs: `CLAUDE.md`, `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README, version 0.4.72.
