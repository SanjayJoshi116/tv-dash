## Why

`npm run bench` (v0.4.118): at 50k rows Statistics `chartRows` takes ~84 ms on a fresh array, about 2× `summarize`, because `showsByYear`, `watchTimeByYear` / `ByDecade`, `completionByGenre`, `seasonsWatchedDepth` and `ratingBuckets` still make their own passes. Eighth of 12 changes for `IDEAS.md` → Utils; covers P3 "Fold the rest into `summarize`". Builds on `sum-by-weighted-totals` (`genreMinutes`, shared sum helper).

## What Changes

- `summarize` gains the accumulators those functions need: shows per first-air year, watch minutes per year, per-genre watched / total episodes, seasons-watched depth counts, rating bucket counts.
- The six functions read from `summarize(data)` with unchanged signatures and results (decades derived from the per-year minutes).
- No behavior change (`skip_specs`); bench re-run, numbers recorded.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/summary.ts`, `derive.ts` (+ `summary.test.ts` equivalence, `derive.bench.ts` numbers).
- Docs: `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Fold the rest into `summarize`"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.127 (`package.json` → `npx -y npm@10 install`)
