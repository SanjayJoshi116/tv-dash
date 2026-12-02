## Why

`tvDataStore.test.ts` sleeps a fixed 5–50 ms (`setTimeout`) waiting for the `localQueue` / IndexedDB writes and superseded boot steps to land. Fixed sleeps are slow and can flake on a busy CI machine. Third of six sequential changes from `IDEAS.md` → Hooks; covers P2 "Deterministic waits for queued writes in store tests". Builds on `remember-local-file`.

## What Changes

- `TvDataStore` gains `whenIdle(): Promise<void>` — resolves once the boot task, the `localQueue` tail and the saved-copy text write in flight have settled (looping until nothing new was queued meanwhile). Documented as for tests; production code doesn't call it.
- Store tests replace the sleeps that wait for writes / superseded boots with `await store.whenIdle()`. Sleeps that only make `Date.now()` advance (e.g. before a refresh, to see `loadedAt` grow) stay or use fake time.
- `tvDataStore.localQueue.test.ts`'s `pause()` → `whenIdle()` where it waits for the queue.
- No user-visible behavior changes (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none — test infrastructure -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/data/tvDataStore.ts` (track the boot promise and the text write; `whenIdle`), `src/data/tvDataStore*.test.ts`, maybe `tvData.fixture.tsx` (expose `whenIdle` from `startStore`).
- Docs: `Claude_History.md` (Tests: store waits), `CLAUDE.md` Tests line if it becomes the rule ("wait with `whenIdle()`, never a fixed sleep"), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, version 0.4.98.
