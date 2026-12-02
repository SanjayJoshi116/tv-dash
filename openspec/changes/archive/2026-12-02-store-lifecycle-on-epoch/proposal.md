## Why

`tvDataStore.ts` still keeps `started` / `disposed` / `running()` beside the epoch `AbortController`, though CLAUDE.md says the epoch is the one staleness idiom. Two lifecycle flags plus an epoch means three things to check, and `set()` / every action asks `disposed` or `running()` separately. First of six sequential changes from `IDEAS.md` → Hooks (the v0.4.95 cleanup-pass ideas); covers P2 "Store lifecycle on the epoch alone".

## What Changes

- The store is created with an **already aborted** epoch. `start()` creates the first live epoch; `dispose()` aborts it and leaves it aborted (no new one).
- `running()` = `!epoch.signal.aborted`. `started` goes; `disposed` stays only if `chooseSource()` must refuse to revive a disposed store (see design — it does: `chooseSource()` returns an aborted signal once disposed).
- `set()` and the actions use the same check; `start()` is idempotent by "the epoch is live or the store was disposed".
- No user-visible behavior changes (`skip_specs`). The existing lifecycle tests (actions before `start()`, after `dispose()`, `start()` twice, open in flight at dispose) stay unchanged.

## Capabilities

### New Capabilities
<!-- none — internal refactor -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/data/tvDataStore.ts` (lifecycle flags → epoch).
- Tests: `src/data/tvDataStore*.test.ts` (unchanged lifecycle tests must pass; one new: `start()` after `dispose()` does nothing).
- Docs: `Claude_History.md` (Data store: lifecycle), `IDEAS.md` (remove the P2 idea), `CHANGELOG.md`, `features.txt`, version 0.4.96.
