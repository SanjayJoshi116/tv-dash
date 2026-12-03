## 1. Fold

- [x] 1.1 Bench baseline (`npm run bench`, `chartRows` 1k / 10k / 50k)
- [x] 1.2 `summary.ts`: year counts, year minutes, per-genre episodes, seasons depth, rating buckets
- [x] 1.3 `derive.ts`: `showsByYear`, `watchTimeByYear`, `watchTimeByDecade`, `completionByGenre`, `seasonsWatchedDepth`, `ratingBuckets` read the summary
- [x] 1.4 `summary.test.ts`: equivalence for all six (fixture + generated rows)
- [x] 1.5 Bench again; keep only if `chartRows` at 50k improves ≥ 30 %, else revert and record

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`; e2e `statistics`, `dashboard`
- [x] 2.2 `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Fold the rest into `summarize`"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.127 (`package.json` → `npx -y npm@10 install`); bench numbers in `Claude_History.md` § Tests

> 2026-12-03: gate failed (`chartRows` at 50k ≈ 12–19 % faster, < 30 %; `summarize` slower) — the fold (1.2–1.4) was reverted per 1.5; numbers and decision in `Claude_History.md` (summarize § Chart accumulators) and `CHANGELOG.md` 0.4.127.
