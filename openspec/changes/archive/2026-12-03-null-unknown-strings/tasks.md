## 1. Types and parser

- [x] 1.1 `types/series.ts`: `IsoDate` brand; field types `IsoDate | null` / `string | null`
- [x] 1.2 `parseSeriesCsv.ts`: `'date'` kind, `poster` → `null`, text fields `optString`; `checkRow` `bad-date` unchanged (message text untouched)
- [x] 1.3 Parser tests: blank / `N/A` / invalid date → `null` (+ notice for invalid), poster rejected → `null`

## 2. Consumers

- [x] 2.1 `formatDate(IsoDate | null)`; truthiness → `!= null` (posters, overview, tagline, dates)
- [x] 2.2 `showSearchText` skips `null`; exports write `null` as an empty cell; round-trip property green — search text never included these fields; null → empty cell; round-trip property green in the unit run
- [x] 2.3 Fixtures: `makeSeries` defaults `null`, `isoDate()` helper

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`
- [x] 3.2 `Claude_History.md` (unknown convention, `IsoDate`), `IDEAS.md` (remove Types P1 "One unknown convention"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.150 (`package.json` → `npx -y npm@10 install`)
