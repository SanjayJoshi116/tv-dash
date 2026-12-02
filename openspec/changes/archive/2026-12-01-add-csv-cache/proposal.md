## Why

Every visit shows skeletons until the CSV arrives over the network — up to the service worker's 8-second network timeout on a slow connection, even though the browser already had the exact same file from the last visit. Showing the last loaded data at once and checking for a newer file in the background makes the dashboard open instantly. Fourth of six sequential Context changes; reuses the background refresh + conditional requests from `auto-refresh-csv`. Covers `IDEAS.md` → Context P3 "Instant paint from cache".

## What Changes

- After each successful load, the CSV text is saved in the browser (IndexedDB, this origin only).
- On the next visit the saved data is shown immediately (no skeleton), then the file is checked in the background exactly like Refresh data: newer data replaces it, unchanged data just updates the age.
- If the check fails, the saved data stays and a small notice says the data may be out of date, with when it was saved and a Retry. The full-screen error only appears when there is no saved copy.
- Resetting saved settings (`?reset` / the recovery screen) also deletes the saved copy.
- A broken saved copy (unreadable, or a CSV that no longer parses) is ignored and deleted; the normal load runs.

## Capabilities

### New Capabilities
- `data-cache`: instant start from the last loaded data, background revalidation, out-of-date notice, reset.

### Modified Capabilities
- `app-recovery`: resetting saved settings also removes the saved copy of the data.

## Impact

- New `src/utils/csvCache.ts` (tiny IndexedDB wrapper, no dependency), `src/hooks/useTvDataSource.ts` (boot from cache, revalidate, `stale` meta), `src/context/` meta value (`source: 'network' | 'cache'`, `revalidateError`), `src/components/AppLayout.tsx` + new `StaleDataNotice.tsx` (above `CsvWarningBanner`, next to `OfflineNotice`), `src/utils/settings.ts` (`resetSettings` deletes the database).
- Tests: `csvCache.test.ts` (fake IndexedDB via `fake-indexeddb` devDependency, or an injected store), `useTvDataSource.test.ts`, `settings.test.ts`; e2e (second visit with the CSV held back renders data, revalidation failure notice, `?reset`).
- Docs: `CLAUDE.md` (data flow, localStorage → storage section, reset list), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README troubleshooting, version 0.4.69.
