## 1. Rank helper

- [x] 1.1 `derive.ts`: `libraryRank(data, series, pick)`
- [x] 1.2 Tests: rank 1, middle, last; ties share rank (1, 1, 3); own value null → `null`; others' nulls excluded from `of`; `0` counted; top-percent rounding

## 2. Show Detail

- [x] 2.1 Rating / watch-time / popularity rank rows (raw popularity as hover text)
- [x] 2.2 Top-10% highlight (≥ 10 known values; rating preferred)
- [x] 2.3 "Open on TMDB" button (`tvId` only, `target="_blank"` + `rel="noopener noreferrer"`), comment on the safety argument

## 3. Tests

- [x] 3.1 e2e (`show-detail`): rank text for a known `TEST_CSV` row; unknown rating → no rank; TMDB link `href` = `https://www.themoviedb.org/tv/<id>`, `target=_blank`, `rel` contains `noopener` (assert attributes, don't navigate)

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 4.2 `CLAUDE.md` (CSV-derived text rule → TMDB exception; derive; Tests), `IDEAS.md` (both P2 ideas → Completed), `CHANGELOG.md`, `features.txt`, README, version bump
