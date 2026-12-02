## Context

`summary.ts`: one loop, `WeakMap` per array, count `Map`s + `rank(map, n)` (value desc, name asc). `countBy(data, keys, n)` handles `string | null | readonly string[]` keys. `topGenreByWatchTime` sorts by value only (stable → first seen wins a tie).

## Goals / Non-Goals

**Goals:** one weighted-sum primitive; one tie rule for genre watch time.
**Non-Goals:** folding the remaining chart passes into `summarize` (next: `fold-chart-passes`).

## Decisions

- **`sumBy(data, keys, weight, n?)`**: same key handling as `countBy` (a show counts once per distinct key), skips rows where `weight(s)` is not > 0 — matches today's `totalRuntimeWatched > 0` filters; `countBy` keeps its signature as a wrapper.
- **`genreMinutes` in `summarize`**, not a separate pass: both genre consumers are on Dashboard + Statistics anyway.
- **Year-keyed sums stay numeric** (`showsByYear`, `watchTimeByYear`, decades): keys are numbers and outputs need gap-free ordered years; they just share a tiny `addTo(map, key, w)` helper — no string round-trip.
- **Tie rule change is intentional** (spec'd) — the tile may name a different genre than before on an exact tie.

## Risks / Trade-offs

- [Tile flips on exact ties] → only on exact equality; covered by the new scenario.
