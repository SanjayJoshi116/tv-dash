## Why

Distribution helpers return six ad-hoc shapes next to `NameValue` / `NameCount`: `{ range, count, min, max }` (`ratingBuckets`), `{ year, count }` (`showsByYear`), `{ decade, hours, from, to }` (`watchTimeByDecade`), `{ year, hours }` (`watchTimeByYear`), `{ genre, pct }` (`completionByGenre`), `{ depth, count }` (`seasonsWatchedDepth`). The chart registry (`CHARTS`) now exists, and every row there re-states which field is the label and which the value (`r => r.name, r => r.value`, `r => r.year, r => r.count`, …). 11 of 13 changes for `IDEAS.md` → Types; covers P3 "Unified bucket type" (the idea said revisit with the registry — it has shipped).

## What Changes

- `Bucket<K, X = {}> = { key: K; value: number } & X` in `types/series.ts` (e.g. `Bucket<string, { min: number; max: number }>` for rating buckets).
- Every distribution helper in `derive.ts` returns `Bucket`s; `NameValue` / `NameCount` become `Bucket<string>` (aliases removed after callers move).
- Charts read `dataKey="key"` / `dataKey="value"`; the registry's `countTable` / `hoursTable` become one `bucketTable(labelTitle, column, rows, format, target)`; `AnimatedPie` takes `Bucket<string>[]`.
- Visible labels, tooltips, chart tables and exported files unchanged (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `types/series.ts`, `utils/derive.ts` (+ tests), `insights.ts`, `components/charts/chartRows.ts`, `chartTable.tsx` (`CHARTS`), `AnimatedPie`, chart cards, `SidebarTabs`, `StatsBar`, `exportData.ts` (stats export column names stay as today — mapped explicitly), tests / fixtures using the old field names.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Types P3 "Unified bucket type"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.158 (`package.json` → `npx -y npm@10 install`)
