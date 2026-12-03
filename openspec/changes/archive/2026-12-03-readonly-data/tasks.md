## 1. Types

- [x] 1.1 `types/series.ts`: `readonly` fields, `readonly` lists, `TvData` alias; `types/filters.ts` list fields `readonly string[]`
- [x] 1.2 `parseSeriesCsv.ts`: internal mutable builder type, returns `TvData`

## 2. Propagate

- [x] 2.1 Store / `useTvData` / `DataGate` / `tvIndex.ts` / `derive.ts` / `showFilters.ts` / `insights.ts` / chart helpers take `TvData`
- [x] 2.2 Components and pages (props, memos); library-boundary casts only where a third-party type demands, each commented
- [x] 2.3 Tests / fixtures compile (spreads, no new casts unless commented)
- [x] 2.4 `grep -rn "TvSeries\[\]" src` → no hits outside tests that build arrays

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`
- [x] 3.2 `CLAUDE.md` Lookups rule wording (`TvData`, read-only)
- [x] 3.3 `Claude_History.md`, `IDEAS.md` (remove Types P1 "Read-only data"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.149 (`package.json` → `npx -y npm@10 install`)
