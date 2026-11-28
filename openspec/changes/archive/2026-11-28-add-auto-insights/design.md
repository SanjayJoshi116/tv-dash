## Context

`derive.ts` already has genre / decade / completion aggregations (`genreDistribution`, `watchTimeByDecade`, `completionByGenre`) used by charts; `progressOf` and `avgRating` exist. Statistics passes a scoped subset to its children (`add-scoped-statistics`). Cross-navigation uses `FilterLink` + `showsLink`.

## Goals / Non-Goals

**Goals:** numbers in pure functions, words in the UI (testable, translatable later); explicit thresholds.

**Non-Goals:** time-based insights (no timestamps); LLM-generated text; user-dismissable insights.

## Decisions

- **Typed insights:** `type Insight = { kind: 'genreShare', genre, pct } | { kind: 'completionGap', high: {genre,pct}, low: {genre,pct} } | { kind: 'ratingByProgress', completed, notStarted } | { kind: 'topDecade', decade, from, to, hours }`. `buildInsights(data)` returns them in fixed order; `InsightsCard` switches on `kind` for the sentence (exhaustive `switch` with `never` check).
- **Thresholds** in one `INSIGHT_MIN` const (`genreShows: 5`, `ratedPerGroup: 5`, `totalWatchMinutes: 60`); genre share requires total watch time > 0. Completion gap shown only if the gap ≥ 15 percentage points (a 3-point gap isn't a story).
- **Genre share:** minutes of shows having the genre / total minutes (a multi-genre show counts fully for each genre, like the charts). Phrased "Drama shows make up 38% of your watch time" — well-defined per genre even though shares across genres sum past 100%.
- **Placement:** Dashboard — card in the right column above Top Genres; Statistics — compact row between `StatsBar` and the tabs. Text uses `Typography.Text`; links via `FilterLink`.

## Risks / Trade-offs

- [Multi-genre shows make shares sum > 100%] → only one share is shown, phrased per genre ("Drama shows make up 38%…"), never as a breakdown.
- [Thresholds hide insights on small libraries] → intended; whole card hidden when empty.
