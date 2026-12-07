## 1. Worker protocol test

- [x] 1.1 Create `src/workers/parseCsv.worker.test.ts` (node env): `vi.stubGlobal('self', { postMessage })` + one `await import('./parseCsv.worker')` in `beforeAll`, spy reset per test, `vi.unstubAllGlobals()` in `afterAll`; a helper that sends a request through `self.onmessage` and returns the posted messages in order
- [x] 1.2 Order with an advancing `performance.now()` (+`PROGRESS_INTERVAL_MS` per call): first message `{ progress: 0 }`; every progress a whole number, non-decreasing, ≤ 100; exactly one result (`ok: true`), and it is the last message; its `result` equals `parseSeriesCsv` of the same text
- [x] 1.3 Throttle with a frozen `performance.now()`: only the forced `{ progress: 0 }` is posted before the result (pins "100 is not guaranteed")
- [x] 1.4 Partial: `rowsCsv(PARTIAL_ROWS + 1)` sent as `{ input, partial: true }` → exactly one `{ partial }` with `PARTIAL_ROWS` rows, before the result; the same input sent plain → no partial; a file of `PARTIAL_ROWS` rows with `partial: true` → no partial (one shared parse where possible)
- [x] 1.5 Errors and inputs: text missing required columns → last message `{ ok: false, message }` with the parser's message, after progress 0; a `Blob` input gives the same result as its text
- [x] 1.6 Clone safety: for a file with warnings and notices, `structuredClone(result)` deep-equals `result`
- [x] 1.7 Prove it bites: temporarily make the worker post 100 unconditionally or post the result before progress 0, confirm 1.2 / 1.3 fail; restore

## 2. Fake follows the contract

- [x] 2.1 `src/utils/parseWorker.fixture.ts`: default `progress` `[0, 40]` (no 100); header comment states the real order (0 first, percents interleaved with the partial, 100 not guaranteed) and names `parseCsv.worker.test.ts` as the contract
- [x] 2.2 `src/utils/parseCsvAsync.test.ts`: `fake()` uses `[0, 40]` and its comment matches; the progress assertion (`[0, 40, 100]`) follows; the explicit `[0, 40, 100]` hold case kept only if it tests something a 100 adds, else `[0, 40]`

## 3. e2e case

- [x] 3.1 `e2e/data-source.spec.ts` "a big file shows how far…": fix the "1 MB worker threshold" comment (500 KB, `WORKER_MIN_CHARS`)
- [x] 3.2 Try ~600 KB instead of ~5 MB without `test.slow()`: keep it only if 5 consecutive runs pass (chip recorded each time); otherwise keep 5 MB and note why in the comment

## 4. Verify & docs

- [x] 4.1 Targeted: `npx vitest run src/workers src/utils/parseCsvAsync.test.ts src/data/tvDataStore.test.ts src/data/tvDataStore.partial.test.ts`; `npm run lint`; `npm run format:check`; the e2e case from 3.2; note the new test file's wall time
- [x] 4.2 Any worker bug found: fixed in `parseCsv.worker.ts` with the new test as the regression case, or a `docs/BUG_BACKLOG.md` entry
- [x] 4.3 `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/workers/` P2 "Test the real worker, not only its stand-in"; the section closes), version 0.4.221 (`package.json` → the CLAUDE.md lock-file command)
