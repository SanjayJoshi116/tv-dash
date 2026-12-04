## 1. Project

- [x] 1.1 `pyproject.toml` (requests; dev: ruff, mypy, pytest), `.python-version`; README setup
- [x] 1.2 ruff + mypy config; fix findings in `series-search.py` / `scripts/` (no behavior change)

## 2. Tests & CI

- [x] 2.1 `tests/conftest.py` loader + `tests/test_core.py` (new_row, us_certification, first_runtime, redact, saved_seasons, CsvStore in a temp dir)
- [x] 2.2 CI `python` job (ruff check, ruff format --check, mypy, pytest); dependabot pip entry

## 3. Verify & docs

- [x] 3.1 `npm run test:gen`, `pytest`, `ruff`, `mypy`; CI job green
- [x] 3.2 `CLAUDE.md` CSV generator (Python checks), `Claude_History.md`; IDEAS also loses P2 "Python checks in CI", `IDEAS.md` (remove Outside `src/` P2 "Declare Python deps"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.174 (`package.json` → the CLAUDE.md lock-file command)
