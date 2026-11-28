## 1. Data

- [x] 1.1 `derive.ts`: full (untruncated) names in chart rows; `languageDistribution` rows carry `code`; decade rows carry `from` / `to`; `ratingBuckets` uses the one-decimal rounded rating
- [x] 1.2 `derive.test.ts`: updated shapes; rounding edge (8.96 → 9–10 band); bucket counts equal `filterAndSortShows` results for the same band
- [x] 1.3 `showsLink.ts`: `years`, `rating`, `language`, `network` options (+ tests)

## 2. Statistics tab in the URL

- [x] 2.1 `ChartsSection.tsx`: `CHART_TABS`, `isChartTab`, controlled `activeTab` / `onTabChange`
- [x] 2.2 `StatisticsPage.tsx`: `tab` param (push on change, replace-correct invalid)

## 3. Drill-down

- [x] 3.1 `DrillTarget` type + `onDrill` prop; `onClick` + `cursor="pointer"` on the 12 drillable series; ticks truncated via `tickFormatter`; tooltip click hint on drillable charts only
- [x] 3.2 `StatisticsPage.tsx`: `onDrill` → `navigate(showsLink(…))` / `/shows/${tvId}` (stable callbacks)

## 4. Tests

- [x] 4.1 e2e `statistics.spec.ts`: Ratings tab survives reload; Back to previous tab; `?tab=nope` → Overview + URL cleaned; click Drama bar → count matches; decade point → years range; network bar with truncated label → full-name filter; scatter dot → Show Detail; Age Rating bar click does nothing; Back from drill-down lands on the same tab
- [x] 4.2 `App.test.tsx`: `/stats?tab=ratings` mounts

## 5. Verify & docs

- [x] 5.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`, `npm run e2e:subpath`
- [x] 5.2 `CLAUDE.md` (Recharts charts: controlled tabs, `onDrill`, names truncated at the tick only; Tests), `IDEAS.md` (both P2 ideas → Completed; P3 chart registry note on keyboard drill-down), `CHANGELOG.md`, `features.txt`, README, version bump
