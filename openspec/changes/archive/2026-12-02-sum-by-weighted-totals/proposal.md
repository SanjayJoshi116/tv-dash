## Why

`countBy` covers weight 1 only, so `topGenreByWatchTime`, `insights.ts`, `watchTimeByYear` / `ByDecade`, `showsByYear` and `milestones.ts` hand-roll their sums with their own tie rules: `topGenreByWatchTime` keeps first-seen order on a tie, `genreShareOfWatchTime` sorts by name — the StatsBar "Top Genre" tile and the insights card can name different genres for the same library. Fourth of 12 changes for `IDEAS.md` → Utils; covers P2 "`sumBy` for weighted totals". Prepares `fold-chart-passes`.

## What Changes

- `sumBy(data, keys, weight, n?)` in `derive.ts` → `NameValue[]` ranked by `rank()` (value desc, then name); `countBy` becomes `sumBy(…, () => 1)`.
- `summarize` gains `genreMinutes: Map<string, number>` (watch minutes per genre, shows with minutes > 0); `topGenreByWatchTime` and `genreShareOfWatchTime` both read it through `rank`, so they always agree.
- Year / decade / milestone sums use `sumBy` where keys are strings, or stay numeric where the key is a year (documented in design).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `insights`: the genre-share insight and the top-genre tile name the same genre, ties broken alphabetically.

## Impact

- `src/utils/derive.ts`, `summary.ts`, `insights.ts`, `milestones.ts` (+ tests; `summary.test.ts` equivalence extended).
- Docs: `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P2 "`sumBy` for weighted totals"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.123 (`package.json` → `npx -y npm@10 install`)
