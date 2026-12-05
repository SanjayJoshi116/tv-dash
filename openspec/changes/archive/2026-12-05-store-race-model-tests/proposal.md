## Why

The data store exists to be right under interleavings (boot vs open vs switch vs refresh vs follow re-read vs dispose), but every store test is a hand-written case from one change. A model-based test explores orders nobody thought to write, and gives the later `src/data/` changes (diffs, guards, new sources, the phase refactor) a safety net. 1 of 13 changes for `docs/IDEAS.md` → `src/data/`.

## What Changes

- A fast-check `commands` model test drives `createTvDataStore()` with random command sequences (start, openFile, switchToSiteData, refresh, refetch, refreshLocal, reconnect, dispose) while `fc.scheduler()` decides when each IndexedDB read / write, fetch and parse resolves.
- Store invariants are checked after every step; a failing run shrinks to a minimal sequence + schedule.
- Test only: no app behavior change.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none (test-only; skip_specs) -->

## Impact

- New `src/data/tvDataStore.model.test.ts`; scheduled fakes for `csvCache`, the CSV fetch and `parseCsvAsync` (shared ones in a `*.fixture.ts`, reusing existing fixtures where they exist).
- Any race it finds is fixed in `tvDataStore.ts` and gets a plain regression case in `tvDataStore.test.ts` (and a `docs/BUG_BACKLOG.md` entry if not fixed here).
- Docs: `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P1 "Model-based race tests for the store"), version 0.4.196 (`package.json` → the CLAUDE.md lock-file command).
