## Why

The dashboard only reads `public/tv_series.csv`, so using it means editing the deployment — anyone opening a hosted copy (e.g. the GitHub Pages build) sees whatever file was deployed, or a "not found" error. Letting people open their own CSV from disk makes the app usable by anyone, keeps the file private (it never leaves the browser), and gives the "Data file not found" error from `type-tv-data-state` a real way out. Big files would freeze the page while parsing, and trying edge cases in the browser needs a demo dataset. Fifth of six sequential Context changes; stores the file with the IndexedDB module from `add-csv-cache`. Covers `IDEAS.md` → Context P2 "Load your own CSV", P3 "Parse in a Web Worker", P3 "Demo / fixture data switch".

## What Changes

- A header **Data** button (`#data-source`) opens a panel showing the current source — the site's `tv_series.csv` or the opened file's name, size and load time — with "Open CSV file…" and, while a local file is in use, "Use the site's data".
- Opening a file (picker or dropping a `.csv` anywhere on the window) reads it in the browser only, parses it with the same rules and warnings, and on success replaces the data in place (URL kept). A file that can't be used (not a CSV, over 20 MB, fatal parse error) shows a message and keeps the current data.
- The opened file is remembered for later visits until "Use the site's data" is chosen or settings are reset. While it's in use, Refresh data, automatic refresh and dev live reload don't apply (there's no server copy to check); the panel offers "Open again" to reload an updated file.
- The "Data file not found" error offers "Open a CSV file…".
- Files of 1 MB and more are parsed off the main thread, so the page stays responsive; smaller ones parse as today.
- Development builds accept `?data=demo` to show a bundled synthetic dataset for that visit (not saved), for screenshots and edge cases. Production builds ignore it.

## Capabilities

### New Capabilities
- `local-csv-source`: open / drop a local CSV, remembered source, switching back, error handling, demo data in development, responsive parsing of big files.

### Modified Capabilities
- `data-freshness`: automatic refresh and dev live reload apply only while the site's CSV is the data source.
- `app-shell-controls`: Refresh data is unavailable while a local file is the data source.

## Impact

- `src/hooks/useTvDataSource.ts` (source kinds, `openFile`, `useSiteData`), `src/utils/csvCache.ts` (second store `source`), new `src/utils/parseCsvAsync.ts` + `src/workers/parseCsv.worker.ts`, new `src/components/DataSourceButton.tsx` + `FileDropOverlay.tsx`, `src/components/AppLayout.tsx`, `src/components/DataGate.tsx` (not-found action), `src/utils/settings.ts` (reset deletes the source), new `src/demo/demoCsv.ts` (dev-only, dynamic import).
- Tests: unit (source switching, file validation, worker fallback, `?data=demo` ignored in production), e2e `data-source.spec.ts` (file chooser, drop, reload keeps it, switch back, broken file, 404 action).
- Docs: `CLAUDE.md` (data flow, safe-text rules apply to local files too, form-field ids), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README, version 0.4.70.
