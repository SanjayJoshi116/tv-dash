## 1. Tooltip style

- [x] 1.1 `src/components/charts/tooltipProps.ts`: `tooltipProps(theme)` (content / label / item style, cursor fill)
- [x] 1.2 Theme contract (`themes.test.ts`): `chartText` ≥ 4.5:1 on `headerBg` for every built-in theme and the Custom samples; fix any theme that fails

## 2. Chart table + card

- [x] 2.1 `src/components/charts/ChartCard.tsx`: title, optional `extra`, `empty` → `Empty` (simple image) at the chart height
- [x] 2.2 `src/components/charts/chartTable.tsx`: `ChartDef` / `CHARTS` (id, tab, title, span, render → `{ empty, emptyText, node }`), `ChartId`; `chartCount.ts` exports `CHART_COUNT`
- [x] 2.3 Move the 14 chart bodies from `ChartsSection` into table entries (same order, same drill-down, same `isAnimationActive`, `debounce={200}`, axis `fontSize: 11`); `ChartsSection` keeps the derive memos, builds a memoized `ctx`, renders the active tab's entries in `ChartCard`s
- [x] 2.4 Every `<Tooltip>` spreads `tooltipProps(theme)`; scatter content reuses its `contentStyle`; Actors / Creators use the shared empty state
- [x] 2.5 Dashboard `SidebarTabs` Ratings chart: themed tooltip; `ExploreCards` text uses `CHART_COUNT`

## 3. Tests

- [x] 3.1 Unit: `chartTable` ids unique, every `ChartTab` has ≥ 1 chart, `CHART_COUNT` = 14; empty rule per chart for `[]` input (render with an empty `ctx`)
- [x] 3.2 e2e (`statistics.spec.ts`): Default Dark — hovered Top Networks tooltip background is dark and text ≥ 4.5:1 (computed styles); a CSV without age ratings → Age Ratings card shows "No age rating data" and no `.recharts-surface`; Dashboard Explore card says "14 charts"
- [x] 3.3 Existing `statistics`, `reduced-motion`, `skeletons` e2e still pass

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 4.2 `CLAUDE.md` (Recharts charts: chart table, `ChartCard`, `tooltipProps`), `IDEAS.md` (three ideas + "Clickable chart marks" → Completed), `BUG_BACKLOG.md` (tooltip bug fixed), `CHANGELOG.md`, `features.txt`, version 0.4.56
