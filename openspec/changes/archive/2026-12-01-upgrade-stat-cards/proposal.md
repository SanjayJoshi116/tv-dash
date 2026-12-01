## Why

Stat tiles are the first thing on the Dashboard, Statistics and Show Detail, but they under-deliver. Statistics spends three of its ten tiles on one number (Hours / Minutes / Years watched) while useful facts (completed shows, not started, typical episode length, the show with the most watch time) are missing. Ambiguous metrics like Completion Rate (episode-weighted, not show-weighted) have no explanation, and tiles that name a genre or network don't lead anywhere. The tile tint is built by appending alpha digits to the color string, which silently breaks for 3-digit colors — Avg Rating falls back to `#ccc` in Default Dark when nothing is rated, losing its border and badge (BUG_BACKLOG). `IDEAS.md` → Components P2 "`StatsBar` with better tiles", P2 "`StatCard` explanations + actions", P2 "Robust tint colors in `StatCard`", P3 "Animated stat values", and P2 "Component tests" (StatCard hover text).

## What Changes

- Statistics tiles: Hours Watched stays (minutes and years in its hover text); Minutes and Years tiles are replaced by Completed Shows, Not Started, Avg Episode Runtime and Most-Watched Show — twelve tiles (6 across on wide screens, so two even rows).
- Tiles can explain themselves: an info icon with a definition on Completion Rate, Avg Rating, Hours Watched, Avg Episode Runtime and other non-obvious metrics.
- Tiles that name something are links: Top Genre / Top Network → Shows filtered to it, Completed / Not Started → Shows with that progress filter, Most-Watched Show → its page; on Statistics the current scope is kept. The same applies to the matching Dashboard tiles.
- Tile tints work for any theme color format (3- or 6-digit hex); Avg Rating with no rated shows keeps its tinted border and badge.
- Numeric tile values count up briefly on first display, except under reduced motion; the final value is exact and screen readers only hear the final value.

## Capabilities

### New Capabilities
- `stat-tiles`: which statistics tiles are shown, their explanations, links, tint and count-up.

### Modified Capabilities
<!-- none -->

## Impact

- `src/components/StatCard.tsx` (`info`, `to`, robust tint, count-up), `StatsBar.tsx` (tile set, `scope` prop), `src/pages/StatisticsPage.tsx` (passes scope), `DashboardPage.tsx` (links / info on its tiles), `src/utils/color.ts` (`withAlpha(color, a)`), `src/utils/derive.ts` (`avgEpisodeRuntime`), new `src/hooks/useCountUp.ts`; `statsExport` summary unchanged.
- `STATS_BAR_COLUMNS` (`constants/ui.ts`) → `{ xl: 6, md: 4, base: 2 }`, shared with `StatisticsSkeleton` (12 placeholder tiles).
- No new dependency (`@ant-design/fast-color` considered; `utils/color.ts` already parses hex).
- Docs: `CLAUDE.md` (StatCard convention, Tests), `IDEAS.md`, `BUG_BACKLOG.md` (StatCard tint → fixed), `CHANGELOG.md`, `features.txt`, README, version 0.4.60.
