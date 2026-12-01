## Context

`ChartsSection.tsx` (~560 lines) builds 14 charts inline in four `Row`s (`overviewCharts`, `watchTimeCharts`, `ratingsCharts`, `peopleCharts`), each a `Card` + `ResponsiveContainer`. Derive results are memoized at the top; drill-down goes through `drillRow` / `onDrill`. Only the scatter has a themed tooltip (`tooltipBg` + `ScatterTooltipContent`); every other `<Tooltip>` is Recharts' default. Actors / Creators fall back to `<Text>No actor data</Text>`. The next change (`add-chart-expand-and-table`) adds per-chart actions, so the structure should make "every chart" one loop.

## Goals / Non-Goals

**Goals:** one tooltip style; one empty state; a typed chart table that later changes extend (expand / table view); no behavior change for drill-down, tabs, animation or reduced motion.

**Non-Goals:** user-hidable charts (possible later from the table, not now); changing which charts exist; Recharts upgrade.

## Decisions

- **`tooltipProps(theme)`** (`src/components/charts/tooltipProps.ts`, pure): returns `{ contentStyle, labelStyle, itemStyle, cursor }` — background `theme.headerBg`, border `theme.chartGrid`, text `theme.chartText`, cursor `{ fill: theme.chartGrid, opacity: 0.4 }` (bars / areas; scatter keeps its own custom content but reuses `contentStyle`). Spread into every `<Tooltip>` alongside the existing `formatter` / `labelFormatter`. A unit test checks `chartText` vs `headerBg` ≥ 4.5:1 for every theme + the Custom samples (added to the theme contract, since `headerBg` wasn't contract-tested against `chartText` yet).
  - Alternative: one custom `content` component for all tooltips — rejected: would re-implement Recharts' formatter / payload rendering for 14 charts.
- **Chart table** (`src/components/charts/chartTable.tsx`): `CHARTS = [{ id, tab: ChartTab, title, span: { xs, md }, render(ctx) }] as const satisfies readonly ChartDef[]`. `ctx` = the memoized rows + theme / screens / reducedMotion / `onDrill` helpers built once in `ChartsSection` (a `ChartContext` object, memoized). `render` returns `{ empty: boolean; emptyText: string; node: ReactNode }`. `ChartsSection` maps the active tab's entries into `<Col>` + `<ChartCard>`. `ChartId` = the ids' union (the next change keys expand / table state by it). `CHART_COUNT = CHARTS.length` exported for `ExploreCards` (imports only the count module — `chartCount.ts` — so the Dashboard chunk doesn't pull Recharts).
  - Derive memos stay in `ChartsSection` (they must be hooks); the table only renders from them.
  - Actors / Creators stay one card with inner tabs (`render` returns the `Tabs` node; `empty` false unless both lists are empty).
- **`ChartCard`** (`src/components/charts/ChartCard.tsx`): `Card size="small"` with `cardStyle`, title, optional `extra` (next change), and `empty` → antd `Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText}` inside a div of the chart's height (no layout jump).
- **Empty rule per chart**: rows with no positive value (`rows.every(r => !r.value)`); rating bands: all counts 0; scatter: no points. Defined per entry next to its render.
- **Dashboard Ratings chart** (`SidebarTabs`): spreads `tooltipProps(theme)` (it already has `theme` as a prop — no new `useTheme()` caller).

## Risks / Trade-offs

- [Refactor of a 560-line component could change drill-down / animation behavior] → existing e2e (`statistics`, `reduced-motion`) cover tabs, drill-down, legend fade; run them before and after; no change to `AnimatedPie`.
- [`memo` on `ChartsSection`] → the chart table is module-level and `ctx` is memoized, so props identity is unchanged.
