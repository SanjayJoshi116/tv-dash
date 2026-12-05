## Context

The contract test reads `FIELDNAMES` from `series-search.py`; `test:gen` runs it via `scripts/run-python.mjs`; `CSV_PATH` is relative to the script's own directory (`public/tv_series.csv`).

## Decisions

- **Keep `CHANGELOG.md` and `CLAUDE.md` at the root:** GitHub and Claude Code look for them there.
- **`CSV_PATH` = `<repo>/public/tv_series.csv`** computed from `tools/` (`parent.parent`), tested.
- **One commit of pure moves, then reference updates** so history (`git log --follow`) stays readable.

## Notes from apply (0.4.188)

- "One commit of pure moves, then reference updates": the moves are `git mv`, but committing is the user's step; git's rename detection keeps `git log --follow` working either way.
- The Tk check moved to `tools/test_series_search.py` (outside `tools/tests/`, so pytest doesn't collect it).
- Not shipped last after all: `react-19-recharts-3` was postponed (its gate needs test runs).

## Risks / Trade-offs

- [A stale path in a doc or script] → `grep` for every old path in the repo as a task; CI runs everything that touches the generator.
