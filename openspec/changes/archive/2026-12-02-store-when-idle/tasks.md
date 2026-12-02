## 1. Store

- [x] 1.1 `pending` set + `track()`; track the boot task, untracked `startSite` calls, `queueLocal` ops and the saved-copy write / confirmation
- [x] 1.2 `whenIdle()` on `TvDataStore` (loops until empty, never rejects) + unit test: resolves after a queued write lands; resolves at once when idle

## 2. Tests

- [x] 2.1 Replace write / superseded-boot sleeps in `tvDataStore*.test.ts` with `await store.whenIdle()` (expose it from the test helpers that start a store)
- [x] 2.2 `tvDataStore.localQueue.test.ts`: `pause()` → `whenIdle()` where it waits for the queue
- [x] 2.3 Leave (and comment) the sleeps that only advance `Date.now()`, or switch them to `vi.setSystemTime`
- [x] 2.4 Grep `setTimeout(r,` in `src/data/*.test.ts`: every remaining one has a reason

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test` (note the store tests' wall time before / after)
- [x] 3.2 `Claude_History.md` (Tests), `CLAUDE.md` Tests rule if added, `IDEAS.md` (remove Hooks P2 "Deterministic waits…"), `CHANGELOG.md`, `features.txt`, version 0.4.98
