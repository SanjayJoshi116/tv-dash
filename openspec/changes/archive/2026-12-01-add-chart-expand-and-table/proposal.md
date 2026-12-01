## Why

Charts are only pictures: screen-reader users get an `aria-label` and nothing else, nobody can read an exact value without hovering, and dense charts (Rating vs Popularity, Shows by Year, Top Actors) are cramped in a half-width card. Drill-down (v0.4.42) is mouse-only — Recharts marks aren't focusable, so keyboard users can't open a chart's shows. `IDEAS.md` → Components P2 "Chart a11y data table", P2 "Expand chart" (and the keyboard drill-down note under P3 "Chart registry"). Builds on `add-chart-cards` (chart table + `ChartCard`).

## What Changes

- Every Statistics chart card gets two actions in its header: **View as table** (toggles the card body between the chart and a table of the same rows) and **Expand** (opens the chart in a large dialog).
- The table lists each row's label and value(s); on drillable charts each label is a link to the same destination a click on the chart opens, so drill-down works from the keyboard and from screen readers.
- The expanded dialog shows the chart at most of the viewport height, with the same tooltip, drill-down and table toggle; a drill-down from it navigates and closes it.
- The table / chart choice is per card and per visit (not saved, not in the URL).

## Capabilities

### New Capabilities
- `chart-detail-views`: per-chart table view and expanded view on Statistics, including keyboard-reachable drill-down.

### Modified Capabilities
<!-- none: stats-navigation's drill-down targets are unchanged; this adds a second way to reach them -->

## Impact

- `src/components/charts/chartTable.tsx` (each entry gains `columns` / `rows` for its table and its drill target per row), `ChartCard.tsx` (`extra` actions, table mode), new `src/components/charts/ChartTableView.tsx`, `ExpandedChart.tsx` (antd `Modal`, `useSuspendShortcuts`).
- No new dependency (antd `Table`, `Modal`).
- Docs: `CLAUDE.md` (Recharts charts, form-field ids), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README, version 0.4.57.
