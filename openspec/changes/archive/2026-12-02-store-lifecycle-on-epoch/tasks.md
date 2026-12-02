## 1. Lifecycle on the epoch

- [x] 1.1 Create the store with an aborted epoch; `start()` makes the live one (returns early when the epoch is live or the store is disposed)
- [x] 1.2 `running()` = `!epoch.signal.aborted`; remove `started`; `dispose()` aborts the epoch without creating a new one
- [x] 1.3 Grep `running()` / `started` / `disposed` in `tvDataStore.ts`: every action uses `running()`, only `start()` and `set()` read `disposed`

## 2. Tests

- [x] 2.1 Existing lifecycle tests unchanged and green (actions before `start()`, after `dispose()`, `start()` twice, open in flight at dispose)
- [x] 2.2 New: `start()` after `dispose()` boots nothing (no fetch, no IndexedDB read, snapshot unchanged)

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`
- [x] 3.2 `Claude_History.md` (Data store: lifecycle), `CLAUDE.md` only if a rule changed, `IDEAS.md` (remove Hooks P2 "Store lifecycle on the epoch alone"), `CHANGELOG.md`, `features.txt`, version 0.4.96
