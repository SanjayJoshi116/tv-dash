## 1. Moves

- [x] 1.1 `git mv` docs to `docs/`, generator (+ module, tests) to `tools/`
- [x] 1.2 Update `CSV_PATH`, `test:gen`, `run-python.mjs`, CI, `pyproject.toml`, contract test path

## 2. References

- [x] 2.1 Update CLAUDE.md, README, openspec docs and other references; `grep` finds no old path

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`, `npm run test:gen`, `pytest`
- [x] 3.2 `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P3 "Tidy the root"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.188 (`package.json` → the CLAUDE.md lock-file command) — Outside `src/` still holds `react-19-recharts-3` (postponed)
- [x] 3.3 After the push to main: CI green
