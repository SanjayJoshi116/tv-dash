## Why

The generator is GUI-only, so adding a season or listing gaps needs Tk and a mouse, and its behavior can't be tested in CI without a display. 11 of 23 changes for `IDEAS.md` → Outside `src/`; before the other generator features so they get a CLI entry and CI tests too.

## What Changes

- The generator splits into a Tk-free core (TMDB client, CSV store, row helpers) and the Tk app; both entry points use the same core.
- Subcommands: `add <title|--id N> [--seasons 1-3,5]`, `list [--missing-posters|--returning]`, plus `--help`. No subcommand → the GUI as today.
- Ambiguous `add` titles print the candidates and exit non-zero unless `--pick N` / `--id` is given.
- CLI tests run in CI (TMDB faked).

## Capabilities

### New Capabilities
- `generator-cli`: see `specs/generator-cli/spec.md`

### Modified Capabilities
<!-- none -->

## Impact

- `series-search.py` (core / CLI / GUI split; entry point unchanged), possibly new `tvdash_gen/` module next to it, `tests/`, README (CLI usage), `CLAUDE.md` CSV generator rules (TMDB calls in workers applies to the GUI only).
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P2 "Headless CLI"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.176 (`package.json` → the CLAUDE.md lock-file command)
