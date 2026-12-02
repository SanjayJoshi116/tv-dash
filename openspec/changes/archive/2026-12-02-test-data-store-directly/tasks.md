## 1. Shared fixtures

- [x] 1.1 `src/utils/csvFetch.fixture.ts`: `fakeResponse`, `deferred`, `stubFetch` (records requests)
- [x] 1.2 `bigCsv()` + `fakeParseWorker({ progress, hold })` beside the parser fixtures
- [x] 1.3 `csvFetch.test.ts`, `csvResource.test.ts`, `parseCsvAsync.test.ts` use them (local copies deleted); suites green (not run yet: held with 4.1)

## 2. Port the hook tests to the store

- [x] 2.1 Record the `it` count of `useTvDataSource*.test.ts` — 71 (69 + demo 1 + localQueue 1)
- [x] 2.2 `src/data/tvDataStore.test.ts`: store harness (`start`, snapshot waits, `dispose` in `afterEach`); port every test, "after unmount" → "after `dispose()`"
- [x] 2.3 Port `.demo.test.ts` and `.localQueue.test.ts` (keep the partial `vi.mock` of `../utils/csvCache`)
- [x] 2.4 Count check: ported = original minus the StrictMode-restart case(s), each listed here — 71 → 71; no test removed. The restart half of "stopping the store mid-open" (start() again after stop()) was dropped; the test is now "dispose() mid-open"

## 3. Remove the wrapper

- [x] 3.1 Delete `src/hooks/useTvDataSource.ts` and the old test files; importers of `MAX_LOCAL_CSV_BYTES` use `data/tvDataStore`
- [x] 3.2 Remove `stop()` from `TvDataStore` (folded into `dispose()`) and the `run` counter; `start()` still idempotent
- [x] 3.3 Update comments naming `useTvDataSource` (grep `src` + `e2e`)

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` (data-source / data-cache specs)
- [x] 4.2 `Claude_History.md` + `CLAUDE.md` if a rule changed (Data flow, store API without `stop`, State shape, Tests list: `src/data/tvDataStore*.test.ts`, fixtures), `IDEAS.md` (remove P2 + P3 fixture ideas), `CHANGELOG.md`, `features.txt`, version 0.4.90
