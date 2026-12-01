## Context

After `add-chart-cards`, every chart is a `CHARTS` entry (`id`, `tab`, `title`, `render(ctx) → { empty, emptyText, node }`) rendered in a `ChartCard`. Drill targets are built inline in each render via `drillRow(rows, toTarget)` / `onSliceClick`. `StatisticsPage` owns `onDrill` (navigate via `drillTo(target, scope)`). Drill-down links elsewhere use `FilterLink` / `showsLink` (safe `to`), and Show Detail uses `/shows/${tvId}`.

## Goals / Non-Goals

**Goals:** one table / expand implementation for all 14 charts; drill targets defined once per chart and shared by the chart click and the table link; accessible dialog.

**Non-Goals:** CSV copy of a table (Export JSON covers it); sortable table columns; saving the view choice.

## Decisions

- **Rows + target once per entry**: each `ChartDef` gains `table(ctx) → { columns: { key, title, format? }[]; rows: { key, label, values, target: DrillTarget | null }[] }`. `render` builds its click handlers from the same `target` function (`toTarget` moved to a per-entry `target(row)`), so a chart element and its table row can't disagree. Pie / scatter entries map index → row the same way.
- **Links in the table**: a `DrillTarget` becomes a `to` via a new pure `drillHref(target, scope)` in `utils/statsNav.ts` (`{ kind: 'shows' } → showsLink(drillTo…)`, `{ kind: 'show' } → /shows/${tvId}`) — the same path `onDrill` navigates to, so it stays within the documented safe-link exceptions (`showsLink` + integer `tvId`). Rendered as `FilterLink` (real `<a>`, prefetch, Ctrl-click); `onDrill` stays for chart clicks. `ChartsSection` gets `scope` as a prop (already known to `StatisticsPage`) only for building hrefs.
  - Alternative: buttons calling `onDrill` — rejected: no middle-click / new tab, and not a link semantically.
- **Table view**: `ChartTableView` = antd `Table` (`size="small"`, `pagination={false}`, `scroll={{ y: chartHeight }}` so the card keeps its height), `rowKey` = row key. Toggle = `Segmented`-free icon `Button` (`TableOutlined` / `BarChartOutlined`, `aria-pressed`, `aria-label` "View <title> as table" / "as chart") in `ChartCard`'s `extra`, id `chart-<id>-table`. State: `Set<ChartId>` in `ChartsSection` (`useState`), reset on remount (tab switch) — acceptable, per visit.
- **Expand**: `ExpandedChart` = antd `Modal` (`width="min(1100px, 95vw)"`, `destroyOnHidden`, `centered`), body renders the same entry with `ctx` whose height is `min(70vh, 640px)` (a `heightOverride` in ctx). Its own table toggle. `useSuspendShortcuts(open)`. Focus return: antd restores focus to the trigger on close (verified in e2e like the cheat sheet). Drill from the dialog: wrap `onDrill` → close then navigate. Trigger id `chart-<id>-expand`, `ExpandAltOutlined`.
- **Empty charts**: no actions (nothing to show).
- **Reduced motion**: the expanded chart reads the same `reducedMotion` (no new animation).

## Risks / Trade-offs

- [Recharts in a Modal measures 0 width on first frame] → `ResponsiveContainer` re-measures on its `debounce`; the Modal is `forceRender`-free and mounts after open — check visually; fallback: render the chart after `afterOpenChange(true)`.
- [More buttons in each card header on phones] → icon-only buttons, `size="small"`; the title ellipsizes.
