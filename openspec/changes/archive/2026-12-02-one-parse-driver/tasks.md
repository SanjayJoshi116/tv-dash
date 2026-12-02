## 1. One driver

- [x] 1.1 Temporary script: run both drivers over the parity cases, `TEST_CSV` and the real CSV (if present); results + error messages identical, re-check main-thread timing on a 5 MB fixture (step ≤ one-shot) — record numbers here. **Done 2026-12-02** against the one-shot driver from git HEAD: `TEST_CSV` (2,067 chars) and the real CSV (114,002 chars) give identical results; 5 MB / 7,084 rows on an idle machine, median of 5: one-shot 199–207 ms, step 200–203 ms (a run during e2e showed 1,728 vs 2,442 ms — load noise)
- [x] 1.2 Pin the parity cases' current outputs as plain expectations in `parseSeriesCsv.test.ts`
- [x] 1.3 `parseSeriesCsv(text)` = the step driver (optional progress stays internal to the worker's call); delete the one-shot body and the parity test

## 2. Bytes to the worker

- [x] 2.1 `parseCsvAsync(string | Blob)` (revised from `ArrayBuffer` transfer — see design): post the Blob to the worker, read it on the main thread below the threshold / on fallback; worker reads Blob messages
- [x] 2.2 `parseCsvAsync.test.ts`: fake worker receives the Blob (not a string), small Blobs parsed on the main thread, a worker load failure still parses the Blob, string input unchanged

## 3. Remembered Blob

- [x] 3.1 `LocalSource` `blob?` / `text?` (validator: exactly one); write Blob, fall back to text on failure
- [x] 3.2 `openFile` passes the File to `parseCsvAsync` (no `file.text()`); `publish` takes `bytes` and optional text; boot reads Blob or text
- [x] 3.3 Tests: `csvCache.test.ts` Blob round trip / legacy text / Blob refused → text; store: open → remembered Blob → boot from it

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` (`data-source`, `data-source-follow`)
- [x] 4.2 `Claude_History.md` + `CLAUDE.md` if a rule changed (CSV parsing, Progress, Data sources' remembered entry), `IDEAS.md` (remove both P3 ideas), `CHANGELOG.md`, `features.txt`, version 0.4.94
