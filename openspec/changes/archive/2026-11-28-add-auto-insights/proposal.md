## Why

Fourteen charts show *what* the data looks like but leave the user to find the story. A few generated sentences ("Drama is 38% of your watch time", "You finish 82% of Crime shows but 40% of Comedy") surface the interesting facts directly, on the Dashboard where people actually look. `IDEAS.md` → Pages P3 ("Auto insights").

## What Changes

- An "Insights" card on the Dashboard and above the charts on Statistics with 3–4 short sentences computed from the library:
  - top genre's share of watch time,
  - biggest completion gap between two genres (each with enough shows),
  - average rating of completed shows vs. not-started ones ("Shows you finished average 8.1; your unstarted ones 7.2"),
  - busiest first-air decade by watch time.
- Each insight appears only when its data is meaningful (minimum sample sizes); otherwise it's skipped. On Statistics, insights follow the active scope (`add-scoped-statistics`).
- Insights that name a genre / decade link to the matching Shows list (via `showsLink`).

## Capabilities

### New Capabilities
- `insights`: which insights exist, their thresholds, and where they appear.

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/insights.ts`: pure functions returning numbers (`genreShareOfWatchTime`, `completionGap`, `ratingByProgress`, `topDecadeByWatchTime`) + `buildInsights(data)` returning typed insight objects (no strings); sentence templating in a small `InsightsCard` component.
- `src/pages/dashboard/` section + `StatisticsPage`.
- Docs: `CLAUDE.md`, `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README.
