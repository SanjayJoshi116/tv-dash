## 1. Header pre-scan

- [x] 1.1 `parseSeriesCsv.ts`: `beforeFirstChunk` resolves the header row per index (exact beats alias; else first wins); `transformHeader(h, i)` reads it; fallback to `canonicalHeader`
- [x] 1.2 Privatize `headerKey` / `CANONICAL_HEADER`; rewrite their tests as parse outcomes
- [x] 1.3 Tests: `Cast` before `Actors/Actresses` (string and `File`/Blob input), two aliases → first, exact twice → first (Papa's `_1`), BOM + padded headers, worker path (`parseCsvAsync` with a fake worker fixture)

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`; e2e `local-csv` / `data-source`
- [x] 2.2 `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Exact header beats an alias"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.125 (`package.json` → `npx -y npm@10 install`); `Claude_History.md` CSV parsing "Forgiving headers" paragraph
