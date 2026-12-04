## Context

`getTvIndex(data)` (WeakMap per data array) already caches `byId`, ranks and the lazily built search text. `progressOf(s)` lives in `showFilters.ts`; `minutesLeft(s)` / `episodesLeft(s)` in `derive.ts`; watch position = array index (last row = most recent).

## Goals / Non-Goals

**Goals:** one definition per derived value, computed once per load.
**Non-Goals:** changing any value's definition; making views part of the store snapshot (they stay derived, behind the index).

## Decisions

- **Composition, not intersection:** `TvSeriesView` holds `show` instead of `TvSeries & {…}`. Spreading 160 objects to add fields would create a second copy of every row, and `byId` / React keys / `memo` comparisons rely on show identity. (The idea text proposed the intersection; composition keeps identity.)
- **Lazy, like `search`:** views are built on first `view()` / `views` call, then cached on the index.
- **`progressOf` / `minutesLeft` stay** as the pure definitions the view calls (tests already pin them); callers outside the index switch to `view(s).progressState` where they have the index at hand. `progressOf` direct calls in tests remain.
- **`watchIndex`** = position in `data` (0 = oldest); `recentFirst` and watch-order nav use it instead of `indexOf`.

## Risks / Trade-offs

- [Code that has a show but no index] → small helpers keep calling `progressOf` / `minutesLeft` directly; acceptable, same definitions.
- [Memory] → 5 small fields × N rows; negligible.
