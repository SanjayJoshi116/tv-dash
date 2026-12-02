## 1. Handle plumbing

- [x] 1.1 `src/types/fileSystemAccess.d.ts` (the members used); `canFollowFiles()` feature check
- [x] 1.2 `csvCache.ts` local source entry: optional `handle`, `lastModified`; validation keeps old entries readable; tests (`lastModified` round trip, old entries still read, an uncloneable handle refused → stored without it)
- [x] 1.3 `useTvDataSource`: `openFile(file, handle?)` stores the handle; `DataSource` local `follow: 'none' | 'active' | 'needs-permission'`; boot reads permission state (`queryPermission`)

## 2. Follow + reconnect

- [x] 2.1 `refreshLocal()` (permission → `getFile()` → unchanged `lastModified` → nothing; changed → `openFile` path; missing file → toast + copy kept, not followed); `DataSourceButton` calls it on `visibilitychange` → visible (it owns the toasts)
- [x] 2.2 `reconnect()` (`requestPermission` in the click; granted → `refreshLocal()`; denied → unchanged)
- [x] 2.3 Unit tests with a fake handle: changed / unchanged / denied / prompt / NotFoundError; no handle → copy behavior unchanged

## 3. UI

- [x] 3.1 `DataSourceButton`: `showOpenFilePicker` when available (cancel → nothing, other errors → hidden input), status line (followed / copy), `#data-source-reconnect`; `requestOpenFile()` uses the same picker path

## 4. Tests

- [x] 4.1 e2e `data-source-follow.spec.ts` (stubbed `showOpenFilePicker`; `data-source.spec.ts` removes it to keep driving the input): open → follow: file changes → hidden → visible → new show, URL kept; unchanged file → no re-parse (toast absent); permission withdrawn → "Reconnect to mine.csv" → denied → copy kept, granted → current file (a stubbed handle can't be stored in IndexedDB, so the boot-time permission check after a real reload has no automated test — `needs-permission` → Reconnect is covered here and in unit tests); without the stub → copy wording + Open again

## 5. Verify & docs

- [x] 5.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` — done 2026-12-01 in the 0.4.77 verification pass (lint + build clean, 1106 unit, 314 e2e, 5 PWA, 9 sub-path)
- [x] 5.2 `CLAUDE.md` (data sources: handles, follow, reconnect, ids), `IDEAS.md` (remove the idea), `CHANGELOG.md`, `features.txt`, README, version 0.4.75
