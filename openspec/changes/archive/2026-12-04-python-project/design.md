## Context

`series-search.py` is one file: TMDB client, CSV store, Tk app. `scripts/test_series_search.py` (run by `test:gen` via `scripts/run-python.mjs`) needs a display. The script is executed by path, not installed.

## Goals / Non-Goals

**Goals:** declared deps; lint + types + pure tests in CI on every push.
**Non-Goals:** splitting the module (`generator-cli` does that), packaging / publishing.

## Decisions

- **`pyproject.toml` without a build backend install step:** `pip install requests ruff mypy pytest` from the declared groups (`pip install --group dev` where supported, else an explicit list in CI); no `src/` layout because the script runs by path.
- **Importing a hyphenated file in tests:** `importlib.util.spec_from_file_location` helper in `tests/conftest.py`, the same way `test_series_search.py` loads it; Tk is not imported at module import time (verify; guard if needed).
- **mypy `--strict` on the pure functions, normal mode on the Tk class** (Tk stubs are loose).

## Risks / Trade-offs

- [`import tkinter` at top level fails on a CI runner without Tk] → move the Tk import into `App` / `main()` if needed (no behavior change).
