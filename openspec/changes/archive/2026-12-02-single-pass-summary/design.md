## Context

After `count-by-helper`, distributions are `countBy(data, pick, n)` — still one pass each. Totals (`sumMinutesWatched`, `totalEpisodesWatched`, `completionRate`, `avgRating`, `avgEpisodeRuntime`) are separate reduces. `getTvIndex` shows the WeakMap-per-array pattern (never mutate a data array).

## Decisions

- **Cache per array identity** (`WeakMap<readonly TvSeries[], Summary>`): `reuseRows` keeps the same array when nothing changed, scoped Statistics creates one filtered array per scope — each summarized once.
- **Summary holds raw `Map<string, number>`s**; `countBy`-based functions become `rank(summary.genres, n)` (the same count-desc-then-name sort, shared helper) so ordering stays identical.
- **Not folded in:** functions that need per-show sorting or ranks (`topByWatchTime`, `maxBy`, `libraryRank`, `similarShows`, `watchOrderNeighbors`) and the year / decade sums (cheap, numeric keys) — the summary covers the multi-pass hot spots only.
- **Equivalence test:** for the fixture library and a generated 2k-row one, every delegated function returns exactly what the pre-change implementation (kept in the test as a reference) returns.

## Risks / Trade-offs

- [A memory leak from caching] → WeakMap, released with the array.
- [Stale cache after mutation] → arrays are never mutated (CLAUDE.md rule).
