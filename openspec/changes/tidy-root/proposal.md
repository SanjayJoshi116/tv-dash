## Why

`features.txt`, `BUG_BACKLOG.md`, `IDEAS.md`, `CHANGELOG.md` and the generator all sit at the top level next to config files. 23 of 23 changes for `IDEAS.md` → Outside `src/`; last on purpose, because it moves paths every other change edits.

## What Changes

- Project docs move to `docs/` (`docs/IDEAS.md`, `docs/BUG_BACKLOG.md`, `docs/features.txt`, `docs/Claude_History.md`); `README.md`, `CHANGELOG.md`, `CLAUDE.md` and `LICENSE` stay at the root (tool conventions).
- The generator moves to `tools/` (`tools/series-search.py` + its module and tests); its script-relative `CSV_PATH` and `test:gen` / CI paths are updated together.
- Every reference (CLAUDE.md, README, openspec docs, CI, contract test reading `FIELDNAMES`) is updated.
- No behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- File moves (`git mv`), `CLAUDE.md` (doc paths, generator path), README, `package.json` scripts, `.github/workflows/*`, `scripts/run-python.mjs`, the CSV contract test (path to the `.py`), `pyproject.toml`, `.gitignore` (`__pycache__` paths).
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P3 "Tidy the root"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.188 (`package.json` → the CLAUDE.md lock-file command)
