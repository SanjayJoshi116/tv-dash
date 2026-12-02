## 1. Sort by my rating

- [x] 1.1 `SortKey` + `'myRating'`, `SORT_LABELS` "My rating", `SORT_VALUE` accessors take `(s, personal?)`, `filterAndSortShows` passes `personal` to the accessor; tests (desc / asc, unrated last both ways, ties in CSV order, no entries → CSV order, `?sort=myRating` round trip)
- [x] 1.2 `ShowsPage` passes entries while `mine` is set **or** sorting by `myRating`; `ShowTable` "My rating" sortable column

## 2. Statistics

- [x] 2.1 `src/utils/personalStats.ts` `personalRatingRows(data, personal)` (points with both ratings, top-5 gaps by displayed TMDB rating, ties → later row) + tests
- [x] 2.2 `CHART_IDS` + `myRating`, `disagreement` (Ratings tab); `ChartsSection` `personal` prop + separately memoized `personalRows` on `ChartContext`; `CHARTS` rows (scatter with y = x line + drill to show + table; disagreement list of `ShowLink`s + table; empty states); `StatisticsPage` passes `usePersonal().entries`; `chartTable.test.tsx` ids updated

## 3. Export with notes

- [x] 3.1 `toSeriesCsv(rows, personal?)` + `PERSONAL_EXPORT_COLUMNS`; tests (columns after the standard ones, yes / number / guarded notes, round trip through `parseSeriesCsv` = same rows, no personal → unchanged output)
- [x] 3.2 FilterBar export: `#shows-export` + a `#shows-export-more` ▾ menu (`Space.Compact`) with `#shows-export-notes` (disabled without entries), `onExport(withNotes)`, `exportFileName('shows-notes', …)`

## 4. Tests

- [x] 4.1 e2e `personal.spec.ts`: rate three shows → `?sort=myRating` order (unrated last) + table column; Statistics Ratings → disagreement list order + gap, its link opens the show (scatter drill shares `showTarget` with the existing Rating vs Popularity chart)
- [x] 4.2 e2e `export.spec.ts`: export with notes → extra columns, guarded note, file re-opened through the Data panel lists the same shows

## 5. Verify & docs

- [x] 5.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` — done 2026-12-01 in the 0.4.77 verification pass (lint + build clean, 1106 unit, 314 e2e, 5 PWA, 9 sub-path)
- [x] 5.2 `CLAUDE.md` (sort keys, `SORT_VALUE` signature, chart rows / `personalRows`, export columns), `IDEAS.md` (remove the two ideas), `CHANGELOG.md`, `features.txt`, README, version 0.4.72
