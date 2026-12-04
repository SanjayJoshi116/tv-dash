## Context

One 636-line file; the Tk `App` calls `TmdbClient` through `run_bg` workers; `CsvStore` writes via temp file + `os.replace`.

## Goals / Non-Goals

**Goals:** Tk-free core, argparse CLI, CI tests for add / list.
**Non-Goals:** `refresh` (added by `bulk-refresh`), output formats other than text.

## Decisions

- **Keep `series-search.py` as the entry point** (README, `test:gen`, muscle memory); move the core to `tvdash_gen/core.py` (importable package name) and the GUI to `tvdash_gen/gui.py`; `series-search.py` dispatches on `sys.argv`.
- **argparse** (stdlib) over click: no new dependency.
- **Season list syntax** `1-3,5` parsed by one helper shared with tests.
- **CLI is synchronous** (no Tk threads); TMDB calls go through the same client.

## Risks / Trade-offs

- [Moving code breaks `test:gen`] → move first with no behavior change, run `test:gen`, then add the CLI.
