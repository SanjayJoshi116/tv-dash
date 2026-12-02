## 1. Parser

- [x] 1.1 `parseSeriesCsv.ts`: `level` on `CsvWarning`; notice reasons appended to `WARNING_REASONS`; existing warnings get `level: 'skipped'`
- [x] 1.2 `checkRow(series)` (pure, exported): the four checks, at most one notice per reason, messages `tv_series.csv: record N (Name) — <why>`
- [x] 1.3 `noticeWarnings` list appended after field + row warnings; "all rows skipped" counts skipped only
- [x] 1.4 Tests: each check (and its non-trigger: `totalEpisodes` 0, `seasons` null, blank date), order + messages of existing warnings unchanged, a notice-only CSV loads, `hashWarnings` of a notice-free CSV unchanged (pin a known hash)

## 2. Banner

- [x] 2.1 `CsvWarningBanner.tsx`: title from per-level counts, `info` type when no skipped rows, four new `REASON_LABELS`
- [x] 2.2 `CsvWarningBanner.test.tsx`: mixed title, notice-only info banner, summary order

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`; e2e `dashboard` warning-banner cases (`TEST_CSV` must not gain notices by accident — check)
- [x] 3.2 `Claude_History.md` (CSV parsing + CLAUDE.md rule check: notice messages are hashed too), `IDEAS.md` (remove Utils P1 "Soft data-quality warnings"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.105
