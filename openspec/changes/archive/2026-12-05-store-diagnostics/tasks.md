## 1. Log

- [x] 1.1 `src/data/storeLog.ts` (ring buffer, display epoch, `formatDiagnostics` redaction) + tests (privacy assertions)
- [x] 1.2 Store hook points; `?debug=store` console output; store test

## 2. UI

- [x] 2.1 "Copy diagnostics" in the Data panel (`useCopyToClipboard`); DOM test

## 3. Verify & docs

- [x] 3.1 (verified 2026-12-05 with 0.4.209 — see CHANGELOG) `npm run lint`, `npm run test`, e2e `data-source`
- [x] 3.2 README, `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P3 "Store diagnostics"), version 0.4.207 (`package.json` → the CLAUDE.md lock-file command)
