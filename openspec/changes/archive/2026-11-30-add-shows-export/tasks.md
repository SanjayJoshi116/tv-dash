## 1. Shared columns

- [x] 1.1 `parseSeriesCsv.ts`: export `CSV_COLUMNS` (header, field, kind); row mapping reads headers from it; strip a leading `'` before a guarded character in string cells
- [x] 1.2 Tests: header array pinned (matches `FIELDNAMES` order); BOM input parses; `'=x` → `=x`, `'hello` unchanged; existing parse tests green

## 2. Export logic

- [x] 2.1 `src/utils/exportData.ts`: `safeCell`, `toSeriesCsv(rows)` (BOM, `\r\n`, lists `', '`, `null` → `''`), `statsExport(data, scope)`, `exportFileName(kind, date)`
- [x] 2.2 `exportData.test.ts`: round trip `toSeriesCsv` → `parseSeriesCsv` deep-equals input for `VALID_ROW`-based fixtures incl. unknowns, commas, quotes, newlines in Overview, formula-like names; `safeCell` cases; JSON shape + scope; file names (local date, zero-padded)
- [x] 2.3 `src/utils/download.ts`: `downloadBlob` (+ jsdom test with stubbed `createObjectURL` / `revokeObjectURL`)

## 3. UI

- [x] 3.1 Shows: "Export CSV" button in the result-count row (disabled at 0), exports the full filtered + sorted list
- [x] 3.2 Statistics: "Export JSON" next to the scope summary

## 4. Tests

- [x] 4.1 e2e (new `export.spec.ts`): filter → `page.waitForEvent('download')` → file name, row count = filtered count across pages, order matches; re-serve the downloaded CSV via the `csv` fixture → same first card names; Statistics scoped export JSON scope + counts

## 5. Verify & docs

- [x] 5.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 5.2 `CLAUDE.md` (CSV parsing: `CSV_COLUMNS`, apostrophe strip; downloads use Blob URLs; Tests), `IDEAS.md` (Export → Completed; print layout remains), `CHANGELOG.md`, `features.txt`, README, version bump
