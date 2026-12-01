## 1. Shared rows and targets

- [x] 1.1 `chartTable.tsx`: per entry `table(ctx)` (columns + rows with `target: DrillTarget | null`); chart click handlers built from the same per-row target
- [x] 1.2 `utils/statsNav.ts`: `drillHref(target, scope)` (pure) + tests — same URL `onDrill` navigates to, `/shows/<int>` for shows, `showsLink` output for lists
- [x] 1.3 `ChartsSection` takes `scope` (StatisticsPage passes it; `memo` holds)

## 2. Table view

- [x] 2.1 `ChartTableView.tsx` (antd `Table`, full names, `FilterLink` labels when `target`, plain text otherwise, height-capped scroll)
- [x] 2.2 `ChartCard` `extra`: table toggle `#chart-<id>-table` (`aria-pressed`, label); per-card state in `ChartsSection`; hidden for empty charts

## 3. Expanded chart

- [x] 3.1 `ExpandedChart.tsx`: `Modal` with the entry rendered at `min(70vh, 640px)`, own table toggle, `useSuspendShortcuts(open)`, drill closes then navigates
- [x] 3.2 Expand action `#chart-<id>-expand` in `ChartCard` `extra`

## 4. Tests

- [x] 4.1 Unit: every `CHARTS` entry's table rows match its chart rows (count + order) for the fixture data; drillable entries have a target for every non-empty row, Actors / Creators / Age Ratings none
- [x] 4.2 e2e (`statistics.spec.ts`): Genres table lists genres in pie order; Tab to "Drama" + Enter → `?genre=Drama` with scope kept; Actors table has no links; expand scatter → dialog chart taller than the card, dot click → `/shows/<id>` and dialog gone; Escape → focus on `#chart-<id>-expand`; `g s` inert while open
- [x] 4.3 Existing statistics / reduced-motion e2e pass

## 5. Verify & docs

- [x] 5.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 5.2 `CLAUDE.md` (charts: table / expand, `drillHref` as a safe-link source; form-field ids), `IDEAS.md` (two ideas → Completed), `CHANGELOG.md`, `features.txt`, README, version 0.4.57
