## 1. Generator

- [x] 1.1 `Last Watched` in `FIELDNAMES` (last); stamped on add / season add, kept otherwise; pytest

## 2. App

- [x] 2.1 `CSV_COLUMNS` optional `date` column; `TvSeries.lastWatched`; parser tests (missing column, empty, unreadable → notice)
- [x] 2.2 Show Detail "Last watched" line (+ skeleton if layout changes); export column; fixtures / `TEST_CSV` / demo CSV
- [x] 2.3 e2e: detail shows the date; old CSV without the column loads

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`, targeted e2e, `pytest`, `npm run test:gen`
- [x] 3.2 README (CSV columns), `features.txt` (feature list), `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P2 ""Last Watched" column"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.182 (`package.json` → the CLAUDE.md lock-file command)
