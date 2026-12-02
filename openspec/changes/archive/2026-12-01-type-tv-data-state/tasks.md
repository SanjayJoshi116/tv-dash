## 1. Structured warnings

- [x] 1.1 `parseSeriesCsv`: `CsvWarning` type + `formatWarning` (exact current text), return `CsvWarning[]`; "no valid rows" error uses `warnings[0].message`
- [x] 1.2 `summarizeWarnings(ws)` (fixed reason order) + tests; `parseSeriesCsv.test.ts` updated (reason / record / name / tvId per case; `.message` equals the old strings)
- [x] 1.3 `CsvWarningBanner`: list / copy / hash from `.message`, summary line by reason (singular / plural); test: hash of `.message` list = hash of the old string list, summary text

## 2. Structured errors

- [x] 2.1 `TvDataError` type; `fetchCsv` throws `HttpError`; `useTvData` classifies by stage (timeout / http / parse / network) after the stale check
- [x] 2.2 `src/utils/dataError.ts` `describeDataError` (404, other http with status-text fallback, timeout with the configured limit, network, parse) + `dataError.test.ts`

## 3. Union state

- [x] 3.1 `TvDataState` union in `useTvDataContext.ts`; `useTvData` builds the variant in its memo; `useTvData.test.ts` asserts `status` (+ error kinds: 404, 500, timeout, network reject, broken CSV)
- [x] 3.2 `DataGate` on `status` (switch; children only in `ready`; offline branch; Copy details with cause) + `DataGate.test.tsx`
- [x] 3.3 `AppLayout` (title input, Refresh `disabled` unless ready), `ShowsPage` clamp on `status`, other pages compile against the union
- [x] 3.4 Rename `TvDataContext.tsx` → `TvDataProvider.tsx`, update imports / comments

## 4. Tests

- [x] 4.1 e2e: CSV route 404 → "Data file not found" + `public/` hint, no "HTTP 404:"; broken header → "couldn't be read" + missing columns; `TEST_CSV` banner summary text
- [x] 4.2 `App.test.tsx` still green (every route)

## 5. Verify & docs

- [x] 5.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 5.2 `CLAUDE.md` (data flow: union + `TvDataError` + `CsvWarning`; DataGate; file name), `IDEAS.md` (remove the four Context ideas + Hooks timeout / statusText ideas), `CHANGELOG.md`, `features.txt`, version 0.4.66
