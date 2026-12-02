## Why

Formatters are scattered: `formatRating`, `formatRuntime`, `truncate` in `derive.ts`, `relativeTime.ts`, Show Detail's private `formatDate`, and bare `toLocaleString()` calls (StatCard, StatsBar, Show Detail vote count) that follow the browser locale while dates are fixed `en-US` — a German browser shows "1.234 votes" next to "Jan 5, 2020". Long watch totals read as "312h 40m". Seventh of 16 changes for `IDEAS.md` → Utils; covers P2 "`format.ts` split + `Intl.NumberFormat`".

## What Changes

- New `src/utils/format.ts` owns every display formatter: `formatRating`, `formatRuntime`, `truncate`, `relativeTime`, `formatDate` (moved; imports updated, no re-exports) plus `formatCount` (grouped, `en-US`), `formatCompact` (`12.3K`) and `formatDuration` (days for ≥ 24 h: `13d 0h`, `2d 4h`).
- One pinned locale (`en-US`) for numbers and dates; no bare `toLocaleString()` left in `src/`.
- `relativeTime` uses `Intl.RelativeTimeFormat('en-US', { numeric: 'auto' })` after "just now" ("5 minutes ago", "yesterday", "3 days ago").
- Per-show watch-time totals (Show Detail watch time / time left, Continue Watching and the watch picker's time left, Highlights, the Shows table, the Top 10 by Watch Time chart) use `formatDuration`; the library-wide "Hours Watched" tiles stay in hours (their label says so and they count up as numbers). Large chart axis ticks (≥ 10,000) use `formatCompact`.

## Capabilities

### New Capabilities
- `number-formatting`: one locale for numbers and dates, day-based long durations, compact large axis values, natural relative times.

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/format.ts` (+ test, absorbing `relativeTime.test.ts` and the formatter cases from `derive.test.ts`); `derive.ts`, `relativeTime.ts` (deleted); ~18 importers (see `grep formatRuntime|relativeTime|truncate|formatRating`); `StatCard`, `StatsBar`, `ShowDetailPage`, `Milestones` / `milestones.ts`, `chartTable.tsx`.
- `CLAUDE.md` Shared helpers: formatters live in `format.ts`; never call `toLocaleString()` bare.
- Docs: `Claude_History.md` (Shared Constants), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.110.
