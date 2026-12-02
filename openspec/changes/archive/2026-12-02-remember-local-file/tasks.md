## 1. csvCache

- [x] 1.1 `RememberedFile` type + `toRemembered()`; `readLocalSource` / `readBoot` return it (`content: CsvInput`)
- [x] 1.2 `rememberLocalFile(file, meta, { handle, signal })` with the four-step cascade; `writeLocalSource` stays exported for tests only (design)
- [x] 1.3 `csvCache.test.ts`: cascade order, Blob refused → text stored, handle refused → stored without it, aborted signal → nothing written, old text entries read as `content: string`

## 2. Store

- [x] 2.1 `openFile`'s queued write → `rememberLocalFile(file, { openedAt }, { handle: fileHandle, signal: chosen })`
- [x] 2.2 Boot's local branch uses `local.content`
- [x] 2.3 `tvDataStore.localQueue.test.ts` and other store tests adapted to the new mock point; write-order assertions unchanged

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` (data-source / data-source-follow / data-cache)
- [x] 3.2 `Claude_History.md` (local file source), `CLAUDE.md` only if a rule changed, `IDEAS.md` (remove Hooks P2 "`writeLocalSource` owns its fallbacks"), `CHANGELOG.md`, `features.txt`, version 0.4.97
