## 1. Slow tests

- [x] 1.1 One full e2e run with the json reporter; list tests > 50 % of their limit — 37 over 50 % under full parallel load, so the cut used is ≥ 20 s (two thirds): 14 tests
- [x] 1.2 `test.slow()` (with measured time) on those tests — 14 + `personal.spec` "Statistics compares with TMDB"

## 2. CI reporting

- [x] 2.1 CI reporters `html` + `json`; upload the report always (7-day retention)
- [x] 2.2 `scripts/flaky-summary.mjs` → job summary of flaky tests

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm run e2e`; dry-run the summary script on a report with a forced retry
- [x] 3.2 `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P2 "Flake visibility"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.168 (`package.json` → the CLAUDE.md lock-file command)
