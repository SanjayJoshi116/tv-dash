## Why

Dashboard, StatsBar and ChartsSection call ~20 `derive.ts` functions, each a full pass over the rows (several build count maps). At ~160 rows it doesn't matter; an opened local file (v0.4.70) can be thousands of rows, and Statistics recomputes for every scope change. Fourteenth of 16 changes for `IDEAS.md` → Utils; covers P3 "Single-pass library summary". Builds on `count-by-helper`.

## What Changes

- `summarize(data)` (`src/utils/summary.ts`) walks the rows once and returns totals (minutes, episodes, total episodes, rating sum / count, runtime sum / count) plus count `Map`s for genres, statuses, networks, languages, age ratings, actors, creators. Cached per data array in a `WeakMap` (like `getTvIndex`).
- The derive functions that are pure totals / counts read from `summarize(data)` — same signatures and results, so no consumer changes.
- Measured with the `parser-derive-bench` change afterwards; no behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- New `summary.ts` (+ test); `derive.ts` (totals / distributions delegate). Pages / components untouched.
- Docs: `Claude_History.md` (derive.ts), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.117.
