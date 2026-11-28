## Context

`SortKey = 'recentFirst' | 'name' | NumericSortKey` (`NumericSortKey` = TvSeries numeric fields, sorted desc with `compareDescNullsLast`; `recentFirst` reverses CSV order). `SORT_OPTIONS` built from `SORT_LABELS: Record<SortKey, string>`. Shows paginates `filtered` into `ShowGrid`. Ratings render through `ratingTierColors` + `formatRating`; poster via `PosterThumb`. `compareAscNullsLast` exists (from `add-time-left`).

## Goals / Non-Goals

**Goals:** one sort pipeline for both views; table is a presentation of `paged`; table sort ⇄ `Filters.sortBy` / `sortDir`.

**Non-Goals:** column chooser, resizable columns, virtualized table (≤ 96 rows per page); table on Dashboard.

## Decisions

- **`SortDir = 'asc' | 'desc'`**, `Filters.sortDir: SortDir | null` (`null` = the key's default: `desc` for `recentFirst` and numeric keys, `asc` for `name`). Storing `null` keeps URLs clean and old saved filters valid. `effectiveDir(key, dir)` helper.
- **Sort keys:** add `progress` (derived `watched / total`, `total` 0 → `null`) and `episodesWatched` (numeric field → just widen `NumericSortKey`). `SortKey` becomes `'recentFirst' | 'name' | 'progress' | NumericSortKey`; a `SORT_VALUE: Record<Exclude<SortKey,'recentFirst'|'name'>, (s) => number | null>` table gives each key's value, so a new key without an accessor fails to compile.
- **Comparator:** nulls last in both directions (`compareDescNullsLast` / `compareAscNullsLast` chosen by direction); ties → CSV order (stable sort). `recentFirst` asc = data order, desc = reversed.
- **Table:** `ShowTable` (memo) — antd `Table` with `dataSource={paged}`, `rowKey="tvId"`, `pagination={false}` (the page's `Pagination` stays shared), `size="middle"`, `scroll={{ x: 'max-content' }}`; columns' `sortOrder` derived from `filters` (controlled), `onChange(_, __, sorter)` → `onSortChange(key, dir)`; `sortDirections={['descend','ascend']}` per column honoring the key's default first. Name cell: `<Link to={`/shows/${tvId}`}>` (`tvId` numeric) + `prefetchShowDetail` on hover/focus. Status `Tag` via `statusTagColor`; genres as small `Tag`s (`genreTagColor`), max 3 + "+n".
- **View toggle:** `Segmented` `id="shows-view"` (icons + labels "Grid" / "Table") right of the result count; state in `ShowsPage`, loaded by `parseShowsView(getSettings().showsView)` (invalid → `grid`), saved immediately (single click, no debounce needed). Not in the URL: a view preference, not part of what's being shown.
- **Direction toggle:** `Button` `id="shows-sort-dir"` with `SortAscendingOutlined` / `SortDescendingOutlined`, `aria-label` "Sort direction: ascending".

## Risks / Trade-offs

- [antd Table default row hover / header colors vs custom themes] → antd tokens from `ConfigProvider` already theme it; check Default Light, High Contrast and OLED Black in the browser.
- [Changing `SortKey` touches the saved-filter validator] → `SORT_KEYS` derived from `SORT_OPTIONS` as today; tests cover old saved values.
- [Rating badge contrast] → reuses `ratingTierColors`; `semantic-colors` e2e extended to table rows.
