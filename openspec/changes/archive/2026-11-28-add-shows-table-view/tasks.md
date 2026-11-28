## 1. Sorting model

- [x] 1.1 `types/filters.ts`: `SortDir`, `Filters.sortDir`, `progress` key, widen `NumericSortKey` with `episodesWatched`; `constants/ui.ts` labels
- [x] 1.2 `showFilters.ts`: `SORT_VALUE` accessors, `effectiveDir`, direction-aware nulls-last comparator, `recentFirst` asc, codec `dir`, `parseFilters` default `null`
- [x] 1.3 Tests: each key asc / desc with nulls last; `recentFirst` asc = data order; progress with total 0; stable ties; codec omits default direction; unknown `dir`; old saved filters

## 2. UI

- [x] 2.1 `FilterBar.tsx`: direction toggle (`id="shows-sort-dir"`, `aria-label`)
- [x] 2.2 New `src/components/ShowTable.tsx` (memo): columns per spec, controlled `sortOrder`, `onSortChange`, name `Link` + prefetch, `PosterThumb`, tier badge, `scroll.x`
- [x] 2.3 `ShowsPage.tsx`: `Segmented` view toggle (`id="shows-view"`), `parseShowsView` + `saveSetting('showsView')`, render `ShowGrid` or `ShowTable` with the same `paged` data; sort change → page 1 (push)

## 3. Tests

- [x] 3.1 e2e (`shows`): toggle → table with same rows; persisted across reload; invalid saved view → grid; Year header twice → oldest first + menu agrees + URL `dir=asc`; rating asc with unknown last; progress sort; name link opens detail; unknowns `–`; 375px no page horizontal scroll; form-field ids
- [x] 3.2 `semantic-colors` e2e: rating badges in table rows ≥ 4.5:1 (Default Light / Dark)

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`; browser check in Default Light, High Contrast, OLED Black
- [x] 4.2 `CLAUDE.md` (sort section: `SortDir`, `SORT_VALUE`; Form fields; React.memo list + `ShowTable`; `showsView` setting in localStorage section; Tests), `IDEAS.md` (→ Completed — all Pages P2 done), `CHANGELOG.md`, `features.txt`, README, version bump
