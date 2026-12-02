## 1. Cap

- [x] 1.1 `capNotices(warnings, max = 50)` pure helper + tests (under / at / over cap, mixed reasons, skipped never capped, order)
- [x] 1.2 `CsvWarningBanner`: memoized summary / title / type / hash; list + copy use the capped list with "+ N more …" lines

## 2. Verify & docs

- [x] 2.1 `CsvWarningBanner.test.tsx`: 120 bad-date notices → 50 items + "more" line; copied text matches; hash equals the full-list hash
- [x] 2.2 `npm run lint`, `npm test`; e2e `csv-warnings`
- [x] 2.3 `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Notice volume"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.124 (`package.json` → `npx -y npm@10 install`)
