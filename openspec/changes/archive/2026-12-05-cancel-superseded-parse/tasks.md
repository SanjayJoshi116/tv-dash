## 1. Parser

- [x] 1.1 `parseCsvAsync` `signal` option: pre-aborted reject, terminate on abort, settle-once, listener cleanup; tests with `parseWorker.fixture.ts`

## 2. Store

- [x] 2.1 `openFile` passes `linked.signal`; abort → `superseded`, never `failed`
- [x] 2.2 `apply` takes the epoch signal (replaces `isStale`) and passes it to the parse
- [x] 2.3 Store tests: newer open / switch / dispose terminate the running worker; `opening` / progress follow the newest open

## 3. Verify & docs

- [x] 3.1 (2026-12-05: full test suite, lint, format:check, build and targeted e2e pass) `npm run lint`, `npm run test`, e2e `data-source` (one worker case)
- [x] 3.2 `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P2 "Cancel a superseded parse" + the `src/workers/` scope pointer), version 0.4.199 (`package.json` → the CLAUDE.md lock-file command)
