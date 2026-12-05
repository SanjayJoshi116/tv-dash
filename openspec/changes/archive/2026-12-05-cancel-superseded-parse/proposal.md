## Why

When a newer open, a source switch or `dispose()` supersedes an open, its worker parses on to the end (up to 20 MB), wasting CPU and memory on a result nobody will use. 4 of 13 changes for `docs/IDEAS.md` → `src/data/`.

## What Changes

- `parseCsvAsync` takes an optional `signal`; on abort it terminates the worker and rejects with an abort error.
- The store passes each open's linked signal (and the epoch's signal for the saved copy / remembered file / demo parses); an aborted parse resolves the open as superseded, as today.
- The main-thread fallback checks the signal between chunks where it can.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `local-csv-source`

## Impact

- `src/utils/parseCsvAsync.ts`, `tvDataStore.ts` (`apply`, `openFile`), `parseWorker.fixture.ts` (terminate observable).
- Tests: `parseCsvAsync.test.ts` (abort before / during / after), store test (a superseded open terminates its worker), model test from `store-race-model-tests` gets the abort path for free.
- Docs: `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P2 "Cancel a superseded parse"; drop the pointer in `src/workers/` scope line), version 0.4.199 (`package.json` → the CLAUDE.md lock-file command).
