## 1. Parser

- [x] 1.1 `CSV_COLUMNS`: optional `aliases`; `headerKey`, canonical-lookup map (uniqueness asserted in a test)
- [x] 1.2 `parseSeriesCsv`: per-parse `transformHeader` (canonical, first wins, unknown → trimmed raw)
- [x] 1.3 Tests: padded / cased / double-spaced headers, each alias, duplicate column (first wins), BOM + padding, missing required still named canonically, worker path (`parseCsvAsync` with `fakeParseWorker`) same result

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`
- [x] 2.2 `Claude_History.md` (CSV parsing), `IDEAS.md` (remove Utils P2 "Forgiving headers"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.111
