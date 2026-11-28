## Context

`ChartsSection` (memo) owns uncontrolled antd `Tabs` (`overview` / `watchtime` / `ratings` / `people`, `destroyOnHidden`) and 14 Recharts charts; derive helpers return truncated names for some charts (`truncate(n.name)`), language names (not codes), decade labels `"1990s"`. `StatisticsPage` only gates data. After `add-more-shows-filters`, Shows understands `genre`, `status`, `years`, `rating`, `lang`, `network`, `q` params via `showsLink`.

## Goals / Non-Goals

**Goals:** `ChartsSection` stays a prop-driven component (no router hooks inside); one `DrillTarget` union; counts == list lengths.

**Non-Goals:** keyboard-operable chart elements (Recharts 2 has no focusable marks; keyboard users reach the same lists via Shows filters and Dashboard / Show Detail links — revisit with the P3 chart registry's per-chart table view); drill-down on Dashboard's own Ratings chart (could reuse later).

## Decisions

- **Controlled tabs:** `ChartsSection` props `activeTab: ChartTab`, `onTabChange(tab)`. `CHART_TABS` const tuple exported (`as const`), `isChartTab` own-key guard. `StatisticsPage` reads `tab` via `useSearchParams`, invalid → `overview` + `replace` correction, change → push. `memo` holds because `onTabChange` / `onDrill` are `useCallback`ed in the page.
- **`DrillTarget`** = `{ kind: 'shows', link: ShowsLinkInput } | { kind: 'show', tvId: number }`; `ChartsSection` calls `onDrill(target)`; the page navigates (`showsLink(...)` / `/shows/${tvId}`). Components never call `navigate` (pages-pull rule).
- **Full names:** derive helpers keep `name` untruncated; charts truncate in `tickFormatter` / `YAxis` `tickFormatter={truncate}` instead of in data. `languageDistribution` adds `code` to each row (the filter needs the ISO code, the chart shows the name). Decade rows add `from` / `to`.
- **Rating buckets:** bucket index from `Math.round(v * 10) / 10` (matches `formatRating` and the rating filter); drill target band `i` → `[i, i + 0.9]`, last band `[9, 10]`. The "Other" bucket in Top Genres (if any) isn't drillable.
- **Recharts wiring:** `onClick` on `Bar` (payload row), `Pie` (`onClick` per sector), `Area`'s `activeDot={{ onClick }}`, `Scatter` `onClick`; `cursor="pointer"` on drillable series. Tooltip: shared `drillHint` line appended via a `formatter`/custom content only for drillable charts.
- **Touch:** first tap on mobile shows the tooltip in Recharts and also fires `onClick` — acceptable: the hint says it navigates; no double-tap logic.

## Risks / Trade-offs

- [Accidental navigation while exploring tooltips on touch] → accepted (above); Back returns to the same tab (tab is in the URL) and scroll is restored (`shows-url-state`).
- [Memo churn from new props] → stable callbacks; e2e `navigation` suite still checks tab panes remount only on switch.
- [Reduced motion] → no new animation; existing `isAnimationActive` untouched.
