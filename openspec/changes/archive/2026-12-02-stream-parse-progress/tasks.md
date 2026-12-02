## 1. Shared parse logic

- [x] 1.1 `parseSeriesCsv.ts`: extract the accumulator (row mapping, warning lists in today's order, fatal rules) and use it in the one-shot parse; all existing `parseSeriesCsv.test.ts` cases green
- [x] 1.2 Row-by-row entry (`parseSeriesCsvSteps(text, onProgress)`, Papa `step`, abort on a fatal error) built on the same accumulator
- [x] 1.3 Parity test: both paths over every fixture + generated CSVs (quoted newlines, BOM, field-count / invalid / duplicate rows, broken quote, empty, all skipped) → deep-equal results or the same error message, incl. warning order

## 2. Worker and async parse

- [x] 2.1 Worker uses the step entry and posts throttled `progress` messages (≥ 100ms apart, integer percent changed)
- [x] 2.2 `parseCsvAsync(text, { createWorker, onProgress, onStrategy })`; `parseCsvAsync.test.ts` (fake worker: progress forwarded, monotonic, no progress on the main-thread path)
- [x] 2.3 Measure step vs one-shot on a 5 MB generated file; switch to `chunk` + record offset if step is > ~20% slower (note the numbers in CLAUDE.md) — 2026-12-02, Papa in Node, 5 MB / 27.6k rows, median of 5: one-shot 246 ms, step 206 ms (0.83×) → step kept

## 3. Progress in the UI

- [x] 3.1 Meta `openProgress` set by `openFile` for worker parses, cleared on success / failure / supersede; tests
- [x] 3.2 ~~`DataSourceButton`~~ one chip `#file-open-progress` ("Reading <name>… N%") in `FileDropOverlay` for picker and drop (the panel closes on pick — see design); e2e `data-source.spec.ts` with a generated ~5 MB file → a percentage visible, then the shows

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` — done 2026-12-02: lint + build clean, 1268 unit, 321 e2e, 5 PWA, 9 sub-path
- [x] 4.2 `CLAUDE.md` (parse paths, progress, parity rule), `IDEAS.md` (remove the idea and the now-shipped "Tests for the new behaviors"; Hooks section left with no open ideas or removed), `CHANGELOG.md`, `features.txt`, version 0.4.87
