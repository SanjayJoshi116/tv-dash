## Context

`StatCard` (`components/StatCard.tsx`) takes `title / value / color / prefix / suffix / precision / formatter / shadow / compact`; tint = `${color}40` border and `${color}22` badge. Used by Dashboard (5 tiles, inline array in `DashboardPage`), `StatsBar` (10 tiles, Statistics, `memo`, gets the scoped subset) and Show Detail (compact tiles). `STATS_BAR_COLUMNS` = `{ xl: 5, md: 4, base: 2 }` is shared with `StatisticsSkeleton`. `showsLink(link, scope)` + `FilterLink` are the safe link path; `progressOf`, `topByWatchTime`, `sumMinutesWatched` exist in `derive.ts` / `showFilters.ts`. `usePrefersReducedMotion()` is the one motion source.

## Goals / Non-Goals

**Goals:** a better tile set; optional `info` / `to` on `StatCard` for every caller; correct tint for any hex; a reduced-motion-aware count-up.

**Non-Goals:** user-configurable tiles; new Show Detail tiles (it gets the tint fix and count-up only); `statsExport` changes.

## Decisions

- **Tint**: `withAlpha(color, alpha)` in `utils/color.ts` → `rgba(r, g, b, a)` via `parseHex` (3 or 6 digits); unparseable input returns the color unchanged (no tint, no crash). `StatCard` uses `withAlpha(color, 0.25)` / `withAlpha(color, 0.13)` (≈ the old `40` / `22`). Tested for `#ccc`, `#cccccc`, invalid.
  - Alternative: `@ant-design/fast-color` (new direct dependency) or CSS `color-mix()` — rejected: our helper already exists; `color-mix` needs Safari 16.2+.
- **`info`**: optional string → `InfoCircleOutlined` inside a `Tooltip`, wrapped in a `button type="button"` with `aria-label="About <title>"` (focusable, reveals on focus). Placed after the title via `Statistic`'s `title` node.
- **`to`**: optional `To` → the whole tile is wrapped in a router `Link` (block, inherit color, `aria-label` "<title>: <value> — view shows"), hover lift via `Card hoverable`. The info button is outside the link (no nested interactive) — layout: link covers badge + value; info button absolutely positioned in the top-right corner. Targets only from `showsLink(…, scope)` or `/shows/${tvId}` (documented safe sources). `undefined` when the value is unknown.
- **Tile set** (`StatsBar`): `avgEpisodeRuntime(data)` (new, `derive.ts`: mean of known `episodeRuntime`, `null` when none), completed / not started via `progressOf`, most-watched = `topByWatchTime(data, 1)[0]` (name, links to the show). Hours tile `title` hover = "`N` h · `M` min · `Y` years". `StatsBar` gets `scope: Scope | null` (StatisticsPage passes it; `memo` holds — scope object memoized there already). Dashboard: Shows Watched → `/shows`, Completion Rate / Avg Rating info only.
- **Count-up**: `useCountUp(target: number, enabled)` (`src/hooks/useCountUp.ts`): rAF from 0 to target over 600ms (ease-out), returns the current number; `enabled = !reducedMotion && typeof value === 'number'`; runs once per mount (a ref latches "done", later value changes jump — no replay on scope change). `StatCard` renders the animated value inside `aria-hidden` and the exact value in a visually hidden span (`VISUALLY_HIDDEN`). Precision applied to the animated number too.
- **Grid**: `STATS_BAR_COLUMNS` → `{ xl: 6, md: 4, base: 2 }` (12 tiles = 2 rows at xl); compact tiles stay ≥ ~170px at 1200px content width.

## Risks / Trade-offs

- [Wrapping tiles in links changes Tab order on Statistics (+4 stops)] → expected; each link is labelled.
- [Count-up during e2e reads] → e2e asserts final values after the animation (or runs with `reducedMotion: 'reduce'` as `statistics.spec.ts` already does); skeleton position test unaffected (layout identical).
- [rAF per tile] → 12 short animations once per mount; cleaned up on unmount.
