## 1. Helper

- [x] 1.1 `derive.ts`: `sumBy`; `countBy` wraps it; tests (weights, list keys deduped, zero / negative weights skipped, ranking + `n`)
- [x] 1.2 `summary.ts`: `genreMinutes`; `summary.test.ts` equivalence with a reference implementation

## 2. Consumers

- [x] 2.1 `topGenreByWatchTime` and `insights.ts` `genreShareOfWatchTime` read `rank(summarize(data).genreMinutes)`; tie test (alphabetical) for both
- [x] 2.2 `watchTimeByYear` / `ByDecade` / `showsByYear` / `milestones.ts`: replace hand-rolled `Map` bumps with the shared helper (results pinned by existing tests)

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`; e2e `dashboard`, `statistics`
- [x] 3.2 `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P2 "`sumBy` for weighted totals"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.123 (`package.json` → `npx -y npm@10 install`); `CLAUDE.md` Shared helpers "Counts: `countBy` / `summarize`" → add `sumBy`
