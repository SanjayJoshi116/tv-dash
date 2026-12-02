## 1. OpenFileResult status

- [x] 1.1 `OpenFileResult` → `status: 'opened' | 'failed' | 'superseded'`; update `openFile`, `refreshLocal`'s mapping
- [x] 1.2 `announceOpen`, `DataSourceButton` (refresh announcement), `FileDropOverlay` → exhaustive `switch` with a `never` check; grep `\.ok` / `'superseded' in` / `.reason` for leftovers
- [x] 1.3 Tests: `dataSourceEvents.test.ts` per status; store tests assert `status`

## 2. Epoch

- [x] 2.1 `anySignal(a, b)` (in `utils/retry.ts` beside `timeoutSignal`) + unit test (either aborts, already aborted, cleanup)
- [x] 2.2 Epoch controller + `chooseSource()` (abort, new epoch, `resource.cancel()`); replace `generation` at its bump sites (`openFile` publish, `switchToSiteData`) and `dispose`
- [x] 2.3 Boot, `startSite`, `apply` callers, the queued remembered-file write: capture the signal, check `aborted` after each await
- [x] 2.4 `openFile`: per-open controller linked to the epoch replaces `openSeq` / `latest()`
- [x] 2.5 `refreshLocal` / `reconnect`: signal instead of `fields.source !== src`; drop `active`
- [x] 2.6 New store tests: a tab-return re-read still waiting on permission while `reconnect` changes only `follow` is not skipped; a file opened while the saved copy is parsing wins over the boot; existing race tests unchanged

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` (data-source / data-source-follow / data-cache)
- [x] 3.2 `Claude_History.md` + `CLAUDE.md` if a rule changed (Data sources: epoch + `status`), `IDEAS.md` (remove P1 + P2 ideas), `CHANGELOG.md`, `features.txt`, version 0.4.91
