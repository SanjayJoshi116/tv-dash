## Why

`series-search.py` imports `requests` but nothing declares it, and the Python code has no lint / type check or CI test without a display (`test:gen` drives Tk locally only). 10 of 23 changes for `IDEAS.md` → Outside `src/`; covers P2 "Declare Python deps" and P2 "Python checks in CI"; first of the generator changes so the later ones land with checks.

## What Changes

- `pyproject.toml`: project metadata, `requires-python` (pinned minor), dependency `requests`, dev group `ruff`, `mypy`, `pytest`; `.python-version`.
- `ruff` (lint + format check) and `mypy` on `series-search.py` and `scripts/`; existing findings fixed.
- Pure-function tests without Tk (`new_row`, `us_certification`, `first_runtime`, `redact`, `saved_seasons`, `CsvStore` against a temp dir) in `tests/` (pytest).
- A CI job `python`: set up Python, install, ruff, mypy, pytest. `test:gen` stays local for the widget-driven part.
- Dependabot gets a pip entry.
- No app or generator behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- New `pyproject.toml`, `.python-version`, `tests/test_core.py`; `series-search.py` (type hints, lint fixes only); `scripts/test_series_search.py` (shares fixtures); `.github/workflows/ci.yml`, `.github/dependabot.yml`; README setup; `CLAUDE.md` CSV generator section (Python checks).
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P2 "Declare Python deps"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.174 (`package.json` → the CLAUDE.md lock-file command)
