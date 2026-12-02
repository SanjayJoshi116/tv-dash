## Context

`parseSeriesCsv(text)` calls `Papa.parse(text, { header: true, skipEmptyLines: true, delimiter: ',' })` once, then: every `FieldMismatch` error → a `field-count` warning (other error types fatal), required-column check, row mapping with `invalid-id` / `duplicate-id` warnings, "every row skipped" fatal. **Warning order is field-count warnings first, then row warnings in record order** — and `hashWarnings` (dismissed warnings) is order-sensitive. `parseCsvAsync` sends ≥ `WORKER_MIN_CHARS` texts to a one-shot module worker (one message in, one out); `useTvDataSource.openFile` holds `opening: boolean` → `DataSourceButton`'s `loading`.

## Goals / Non-Goals

**Goals:** a percentage for big local-file parses; byte-for-byte identical results.

**Non-Goals:** progress for `file.text()` (reading from disk is fast next to parsing) or for the site CSV download; cancelling a running parse.

## Decisions

- **Papa `step` mode inside the worker, not `chunk`.** `step` delivers one row with its own `errors` and `meta.cursor` (characters consumed), so the record counter is ours and error rows can't be chunk-relative. The shared logic moves into a small accumulator — `createSeriesAccumulator()` with `addRow(raw, errors, recordIndex)` / `finish(fields)` — used by both the one-shot path (iterating `result.data` / `result.errors` as today) and the step path, so mapping, warnings and fatal rules exist once. To keep the order, the accumulator collects `field-count` warnings and row warnings in two lists and concatenates them in `finish` — exactly today's order.
- **Fatal errors in step mode:** a non-`FieldMismatch` error in any step → `parser.abort()` and the same `CSV parse error: …` message.
- **Parity is the contract**: a test runs both paths over every fixture plus generated CSVs and asserts deep equality of `{ rows, warnings }` or of the thrown message. Implementation must not land without it green.
- **Progress messages** `{ type: 'progress', fraction }` from the worker, throttled to one per 100ms and only when the integer percent changed; final `{ type: 'done' | 'error' }` as today. `parseCsvAsync(text, { createWorker, onProgress, onStrategy })` (options object — `onStrategy` from `measure-load-timing` joins it).
- **State:** meta gains `openProgress: { name: string; percent: number } | null`, set only by `openFile` for worker parses, cleared in its `finally` and on supersede. Revised during apply: the Data panel closes as soon as a file is picked, so the Open button can't carry it — `FileDropOverlay` (already the window-level file UI) renders one status chip `#file-open-progress` "Reading <name>… N%" for both the picker and a drop. Lives in meta, so pages never re-render per tick.

## Risks / Trade-offs

- [`step` mode slower than one-shot] → measured with the timing from `measure-load-timing` on a 5 MB fixture; if more than ~20% slower, use `chunk` with an explicit record offset instead (same accumulator, same parity test).
- [Progress messages flooding the main thread] → throttle + percent-change filter keeps it ≤ 10/s.
