## Why

The CSV parser has two drivers — `parseSeriesCsv` (Papa one-shot, main thread) and `parseSeriesCsvSteps` (Papa step mode, the worker's progress) — sharing one accumulator, with a parity test over 11 cases keeping them aligned. Step mode measured slightly faster (206 vs 246 ms on 5 MB), so the one-shot driver buys nothing. Separately, a 20 MB local file exists several times at once: the `file.text()` string on the main thread, its structured clone posted to the worker, and the IndexedDB entry's clone. Sixth of seven sequential changes from `IDEAS.md` → Hooks; covers P3 "One parse driver" and P3 "Transfer the file to the worker" (both reshape the parse entry points).

## What Changes

- One driver: `parseSeriesCsv(text)` *is* the step parse (no progress callback); the separate one-shot path and the parity test go. Rows, warnings (order included) and every fatal error message stay identical — checked against the current outputs before the switch.
- A local file is handed to the parse worker as the `File` itself (a Blob — posted by reference, read there; revised from an `ArrayBuffer` transfer, which would leave nothing for the main-thread fallback); the main thread keeps no text copy of a big file. Small files are read on the main thread as now.
- The remembered local file is stored as the `File` (a Blob — no main-thread string clone); older remembered entries with a `text` field still load. If the browser can't store the Blob, the text is stored as today.
- No user-visible behavior changes (`skip_specs`): same parse results, same progress chip, same remembered-file behavior.

## Capabilities

### New Capabilities
<!-- none — internal refactor -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/parseSeriesCsv.ts` (one driver), `src/utils/parseCsvAsync.ts` (`string | ArrayBuffer` input, transfer list), `src/workers/parseCsv.worker.ts` (decode bytes), `src/utils/csvCache.ts` (`LocalSource.blob?`, `text?`; validator accepts either), `src/data/tvDataStore.ts` (`openFile` reads bytes; boot reads a remembered Blob; timing `bytes` from `byteLength`).
- Tests: `parseSeriesCsv.test.ts` (parity suite → a pinned-output suite: the 11 cases' rows / warnings / error messages), `parseCsvAsync.test.ts` (bytes transferred — the fake worker sees an `ArrayBuffer` and the caller's buffer is detached; main-thread decode for small input), `csvCache.test.ts` (Blob entry round trip, legacy text entry, Blob put refused → text), store tests (remembered Blob boot).
- Docs: `Claude_History.md` + `CLAUDE.md` if a rule changed (CSV parsing / Progress paragraph, Data sources), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, version 0.4.94.
