## Why

The dashboard is read-only: a filtered list ("my completed Crime shows", "unstarted shows rated 8+") or a set of statistics can be looked at but not taken anywhere — into a spreadsheet, a message, or another tool. Exporting what's on screen is the natural next step after filtering, scoping and drill-down. `IDEAS.md` → Pages P3 ("Export").

## What Changes

- Shows: "Export CSV" downloads **all** shows matching the current filters and sort (not just the visible page) with the same columns as `tv_series.csv`, so the file re-imports into the dashboard and opens in spreadsheets.
- Statistics: "Export JSON" downloads the summary numbers and every chart's data for the current scope (`add-scoped-statistics`), with the scope and export date included.
- File names include the date (`tv-shows-2026-11-25.csv`, `tv-stats-2026-11-25.json`).
- Spreadsheet formula injection is neutralized in CSV output (cells starting with `=`, `+`, `-`, `@`, tab or carriage return are prefixed with `'`).
- A printable Statistics layout is **not** included (it would need a documented exception to the no-CSS rule) — left in `IDEAS.md`.

## Capabilities

### New Capabilities
- `data-export`: what is exported from Shows and Statistics, file format and naming, and CSV safety.

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/parseSeriesCsv.ts`: column names as one exported `CSV_COLUMNS` table (parse and export share it); new `src/utils/exportData.ts` (`toSeriesCsv(rows)` via `Papa.unparse`, `statsExport(data, scope)`, `safeCell`, `exportFileName(kind, date)`), `src/utils/download.ts` (`downloadBlob(name, type, text)` — Blob URL + `a[download]`, revoked after click).
- `src/pages/ShowsPage.tsx` / `FilterBar` (button), `src/pages/StatisticsPage.tsx` (button).
- No new dependency (`papaparse` already present).
- Docs: `CLAUDE.md` (CSV parsing: shared `CSV_COLUMNS`; Tests), `IDEAS.md` (Export → Completed, print layout kept as a remaining idea), `CHANGELOG.md`, `features.txt`, README.
