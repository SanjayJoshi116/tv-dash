## 1. Refactor

- [x] 1.1 Capture `parseSeriesCsv(DEMO_CSV)` (rows + warnings) before the change (throwaway script or a temporary test)
- [x] 1.2 `src/demo/demoCsv.ts`: `CsvHeader` type from `CSV_COLUMNS` (`as const`), `quote()` (RFC 4180), `toCsvRow(record)` over `CSV_COLUMNS` (unset = empty)
- [x] 1.3 `demoRow(s)` builds the record (derived cells + defaults), then applies `s.cells` overrides; header row unchanged; the broken record stays a raw string
- [x] 1.4 Parsed output equals the capture from 1.1 (same rows, same warnings); remove the throwaway check

## 2. Verify & docs

- [x] 2.1 Targeted: `npx vitest run src/data/tvDataStore.demo.test.ts`; e2e `data-source` "?data=demo …"; `node scripts/write-demo-csv.mjs` after `npm run build:pages` (row count unchanged); `npm run lint`; `npm run format:check`
- [x] 2.2 `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/demo/` P2 "Rows by column name, not position"), version 0.4.222 (`package.json` → the CLAUDE.md lock-file command)
