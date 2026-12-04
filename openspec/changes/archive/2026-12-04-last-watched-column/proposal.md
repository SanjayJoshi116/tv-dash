## Why

The CSV has no timestamp, so the app can only use row order: no "watched this year", streaks or time-based charts. 17 of 23 changes for `IDEAS.md` → Outside `src/`.

## What Changes

- The generator stamps an optional `Last Watched` column (ISO date) on every add and on updates that add seasons; existing rows stay empty until touched.
- The app parses it as an optional column (`null` when missing or unreadable, with a notice for an unreadable value); `CSV_COLUMNS` and `FIELDNAMES` change together (the contract test enforces it).
- Show Detail shows "Last watched <date>" when known; "recent" ordering stays row order (dates are partial for old rows).
- Exports round-trip the column.

## Capabilities

### New Capabilities
- `watch-dates`: see `specs/watch-dates/spec.md`

### Modified Capabilities
<!-- none -->

## Impact

- `series-search.py` `FIELDNAMES` + row writes; `src/utils/parseSeriesCsv.ts` (`CSV_COLUMNS`, optional), `src/types/series.ts` (`lastWatched: IsoDate | null`), Show Detail, `exportData` (column order), fixtures (`TEST_CSV`, `series.fixture.ts`), demo CSV; tests.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P2 ""Last Watched" column"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.182 (`package.json` → the CLAUDE.md lock-file command)
