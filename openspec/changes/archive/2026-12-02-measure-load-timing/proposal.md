## Why

The data layer has grown several speed-ups — the saved-copy instant start (0.4.69), worker parsing for big files (0.4.70), 304 refreshes (0.4.68) — but nothing measures them, so there's no way to tell how long a load takes, which part dominates, or whether a change made it slower. Fourth of nine sequential changes from `IDEAS.md` → Hooks; covers P2 "Load timing".

## What Changes

- Every data load (saved copy at boot, site CSV full load / refresh, local file, demo) records **how long it took to get the text and to parse it**, plus where the data came from and whether the parse ran in the background — as standard browser performance entries (visible in DevTools' Performance panel, prefixed `tvdash:`), always.
- The app also records **app start → data on screen** and **app start → first chart drawn**, so the saved-copy start and the worker can be compared against a full load.
- In development builds the Refresh data tooltip adds the last load's timing ("fetch 84 ms · parse 31 ms"); production shows no timing text.

## Capabilities

### New Capabilities
- `load-timing`: data loads and first render are measured and available to developers.

### Modified Capabilities
<!-- none -->

## Impact

- New `src/utils/loadTiming.ts` (pure-ish wrapper over `performance.mark` / `measure`, guarded when `performance` lacks them; `LoadTiming` type), `src/hooks/useTvDataSource.ts` (time fetch + parse per load; `loadTiming` in the meta value), `src/utils/parseCsvAsync.ts` (reports whether a worker parsed), `src/context/useTvDataContext.ts` / `TvDataProvider.tsx` (meta field), `src/main.tsx` (start mark), `src/components/RefreshDataButton.tsx` (dev-only line), the first-chart mark in `ChartCard` + the Dashboard ratings chart (`SidebarTabs`).
- Tests: `loadTiming.test.ts`, `useTvDataSource.test.ts` (timing per origin, a 304 → fetch only, no `performance.measure` → no crash), `parseCsvAsync.test.ts` (worker flag), `RefreshDataButton` tooltip (dev vs prod via `import.meta.env.DEV` stub).
- Docs: `CLAUDE.md`, `IDEAS.md`, `CHANGELOG.md`, `features.txt`, version 0.4.82.
