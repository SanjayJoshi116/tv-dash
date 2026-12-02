## Why

The usual workflow is to add a show in `series-search.py`, then switch back to the dashboard — which still shows the old data until you find and press Refresh data (v0.4.63). In development it's the same after every generator save. Every refresh also downloads and compares the whole file even when nothing changed. Third of six sequential Context changes; builds on the split meta context from `add-tv-data-selectors` (a no-change refresh re-renders no page). Covers `IDEAS.md` → Context P2 "Auto-refresh on focus" and P2 "Dev live reload of the CSV".

## What Changes

- When the dashboard tab becomes visible again and the data is at least 30 seconds old, it refreshes in the background — same rules as Refresh data (page stays, URL kept, failure keeps the data) but a failed automatic refresh shows no message. Not while offline, loading, after a load error, or while a refresh is already running.
- Background refreshes are conditional requests: the server's validators (`ETag` / `Last-Modified`) from the last load are sent back, and a "not modified" answer only updates the data age — no download, no parse.
- In development (`npm run dev`), saving `public/tv_series.csv` (e.g. from `series-search.py`) refreshes the open app within about a second, without a page reload. No code ships to production builds for this.

## Capabilities

### New Capabilities
- `data-freshness`: automatic background refresh when returning to the tab, conditional (not-modified) refreshes, and dev live reload of the CSV.

### Modified Capabilities
<!-- none — Refresh data (app-shell-controls) keeps its behavior; it gains the conditional request transparently -->

## Impact

- `src/hooks/useTvDataSource.ts` (validators, 304 handling, `refresh({ silent })`), `src/context/TvDataProvider.tsx` (visibility listener, dev HMR hook), new `src/hooks/useRefreshOnVisible.ts`, `vite.config.ts` (new `tvdash-csv-watch` dev plugin), `src/vite-env.d.ts` if a custom event type is needed.
- Tests: `useTvDataSource.test.ts` (304, validators), new `useRefreshOnVisible.test.ts`; e2e `shell.spec.ts` (tab hidden → CSV changed → visible → new show).
- Docs: `CLAUDE.md` (data flow, PWA note on 304), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README, version 0.4.68.
