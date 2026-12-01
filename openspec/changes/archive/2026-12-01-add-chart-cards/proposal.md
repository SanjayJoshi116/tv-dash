## Why

Statistics charts look and behave inconsistently: every Recharts tooltip (except the scatter's) uses Recharts' default white box and grey hover cursor, which glares on dark themes (BUG_BACKLOG: "Recharts tooltips use the default white box"), and only Actors / Creators handle missing data — Age Rating, Languages, Seasons Watched etc. render blank axes when the CSV has no values for them. The 14 charts are also hand-placed in four tab bodies, so the chart count is hard-coded elsewhere ("14 charts…" on the Dashboard Explore card) and per-chart features (expand, table view — next change) would have to be added 14 times. `IDEAS.md` → Components P1 "Themed chart tooltips", P1 "Empty-chart states", P3 "Chart registry".

## What Changes

- Every chart tooltip (Statistics and the Dashboard Ratings chart) uses theme colors for its box, text and hover cursor, readable in every theme.
- Every Statistics chart with no data shows a compact "No data" empty state instead of blank axes; Actors / Creators use the same state.
- Charts are declared once in a chart table (id, tab, title, render); the tab bodies, the chart count shown on the Dashboard and future per-chart actions come from it. Chart order and drill-down behavior are unchanged.
- `IDEAS.md`: "Clickable chart marks" (shipped in v0.4.42) moves to Completed.

## Capabilities

### New Capabilities
- `chart-cards`: consistent chart presentation on Statistics and the Dashboard — themed tooltips and hover cursor, empty states, and a single source for the chart list and count.

### Modified Capabilities
<!-- none — drill-down (stats-navigation) is unchanged -->

## Impact

- `src/components/ChartsSection.tsx` (split into a chart table + a shared `ChartCard`), new `src/components/charts/` (`chartTable.tsx`, `ChartCard.tsx`, `tooltipProps.ts`), `src/pages/dashboard/SidebarTabs.tsx` (Ratings chart tooltip), `src/pages/dashboard/ExploreCards.tsx` (count from the table), `StatisticsSkeleton` unchanged (same grid).
- No new dependency.
- Docs: `CLAUDE.md` (Recharts charts section), `IDEAS.md`, `BUG_BACKLOG.md` (tooltip bug → fixed), `CHANGELOG.md`, `features.txt`, version 0.4.56.
