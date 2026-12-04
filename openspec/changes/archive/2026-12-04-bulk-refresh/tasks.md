## 1. Core

- [x] 1.1 `TMDB_FIELDS` (tested against `FIELDNAMES` minus watched fields); refresh routine (collect, diff, single write)
- [x] 1.2 Summary (changed / now Ended / new episodes / failed); tests with a fake TMDB

## 2. Entry points

- [x] 2.1 GUI "Refresh all" (progress, cancel, summary dialog); `test:gen` case
- [x] 2.2 CLI `refresh`; test

## 3. Verify & docs

- [x] 3.1 `pytest`, `ruff`, `mypy`, `npm run test:gen`
- [x] 3.2 README, `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P1 "Bulk metadata refresh"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.178 (`package.json` → the CLAUDE.md lock-file command)
