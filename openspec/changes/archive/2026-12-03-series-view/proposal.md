## Why

Pages and helpers recompute per-show derived values with their own edge-case handling: watch share (`episodesWatched / totalEpisodes` in `showFilters.ts` twice, progress bars, charts), progress state (`progressOf`), watch position (index in the CSV, used for "recent" and watch-order nav) and minutes left (`minutesLeft`). 6 of 13 changes for `IDEAS.md` → Types; covers P2 "Enriched series type".

## What Changes

- `TvSeriesView` (in `types/series.ts`): `{ show: TvSeries; progress: number | null; progressState: Exclude<Progress, 'all'>; watchIndex: number; remainingMinutes: number | null }`.
- Computed once per data array next to `getTvIndex` (same WeakMap lifetime): `getTvIndex(data).view(show)` / `.views` (array in CSV order).
- `progress` = `episodesWatched / totalEpisodes` clamped to `[0, 1]`, `null` when `totalEpisodes` is unknown / 0 (matching today's sort key); `progressState` from `progressOf`; `remainingMinutes` from `minutesLeft`.
- Sort keys, progress filter, Continue Watching ordering, progress bars, completion charts, watch-order nav read the view instead of recomputing.
- No behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `types/series.ts`, `utils/tvIndex.ts` (+ tests), `showFilters.ts` (sort accessors, `progressOf` callers), `derive.ts` (`minutesLeft`, `watchOrderNeighbors`), Show cards / table progress, Show Detail progress, dashboard sections, `insights.ts` / completion charts.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Types P2 "Enriched series type"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.153 (`package.json` → `npx -y npm@10 install`)
