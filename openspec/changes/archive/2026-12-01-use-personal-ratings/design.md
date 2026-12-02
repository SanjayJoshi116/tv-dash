## Context

Personal entries live in `PersonalProvider` (`usePersonal()` → `entries: PersonalData`, `personalEntry(data, tvId)`); pages pass them down as props. Sorting: `SortKey` + `SORT_LABELS` (direction-free labels) + `SORT_VALUE: Record<…, (s) => number | null>` + `filterAndSortShows(data, filters, index, personal?)` (personal already threaded for the Mine filter); `ShowsPage` passes entries only while `mine` is set. Charts: `CHART_IDS` (`chartCount.ts`) → `CHARTS` rows in `chartTable.tsx` (`render(ctx)`, `table(ctx)`, per-row target functions), rows from pure `chartRows(data)` memoized once per data array in `ChartsSection`, `ChartContext` memoized. Export: `toSeriesCsv(rows)` over `CSV_COLUMNS`, text cells through `safeCell`; `#shows-export` button in FilterBar's `actions` slot.

## Goals / Non-Goals

**Goals:** one sort pipeline (no special-case sort for my rating); charts keep `chartRows` keyed on data only (personal rows separate, so a note edit never recomputes every chart); export file stays re-importable.

**Non-Goals:** importing personal columns from a CSV (export / import JSON stays the restore path); a "my rating" filter range; personal data in the Statistics JSON export.

## Decisions

- **Sort** — `SortKey` gains `'myRating'`; `SORT_VALUE` becomes `Record<…, (s: TvSeries, personal?: PersonalData) => number | null>`, `myRating: (s, p) => (p ? personalEntry(p, s.tvId)?.myRating ?? null : null)`; the other accessors ignore the second argument. `filterAndSortShows` passes `personal` to `value(a, personal)`. `defaultSortDir('myRating')` = desc (only `name` is asc). `ShowsPage`: `const listPersonal = deferredFilters.mine || deferredFilters.sortBy === 'myRating' ? personal : undefined` (same memo rule as the Mine filter). Without entries every value is `null` → CSV order, matching "unrated last, ties in watch order".
  - Alternative: a separate personal sort branch — rejected: the generic nulls-last comparator already gives the required order.
- **Table column** — `ShowTable` adds `{ ...sortable('myRating'), title: 'My rating', align: 'right', render: mine?.myRating ?? '–' }` after Rating (uses the `personal` prop it already has).
- **Chart rows** — pure `personalRatingRows(data, personal)` (`utils/personalStats.ts`) → `{ points: { tvId, name, tmdb, mine }[]; disagreements: { tvId, name, tmdb, mine, gap }[] }` (`gap = |mine − displayedRating(tmdb)|`, rounded to one decimal; top 5, ties → later CSV row first). Only shows with both ratings. `ChartsSection` gets `personal` as a prop (from `StatisticsPage`, scoped subset → same `subset` data), memoizes `personalRatingRows(subset, personal)` separately from `chartRows`, and puts it on `ChartContext` as `personalRows`. Two `CHARTS` rows on the Ratings tab: `myRating` (Recharts `ScatterChart`, x = TMDB 0–10, y = mine 1–10, a dashed y = x reference line, `tooltipProps(theme)`, `onDrill` → `{ kind: 'show', tvId }`, table: name / TMDB / mine) and `disagreement` (a list rendered with `ShowLink`s + `formatRating`, table = same rows). `empty` when no points ("No shows rated by you yet — rate them on their pages to compare with TMDB").
- **Export** — `toSeriesCsv(rows, personal?)`: with `personal`, headers + `PERSONAL_EXPORT_COLUMNS` (`Favorite`, `My Rating`, `Dropped`, `Notes`) and cells `yes` / `''`, the number / `''`, `yes` / `''`, `safeCell(notes)`. The parser maps by header names (`CSV_COLUMNS`), so extra columns are ignored — the round-trip test pins it. FilterBar's export becomes a `Space.Compact` pair: `#shows-export` (plain export, unchanged) + `#shows-export-more` (▾, antd `Dropdown`) whose item `#shows-export-notes` is "Export CSV with my notes" (disabled when there are no personal entries); `onExport(withNotes: boolean)`. File name `tv-shows-<date>.csv` / `tv-shows-notes-<date>.csv`.

## Risks / Trade-offs

- [Sorting by My rating with entries changing in another tab re-sorts the list live] → accepted; same as the Mine filter.
- [A second button next to Export] → `#shows-export` keeps its id and behavior; e2e selectors unchanged.
- [Scatter overplotting at integer ratings] → small jitter-free points with 0.7 opacity; the table view is the precise reading.
