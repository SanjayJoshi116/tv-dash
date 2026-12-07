## Context

`parseCsv.worker.ts` is ~50 lines: on import it assigns `self.onmessage`; each message builds its own throttle state (`lastPercent`, `lastPost`, `performance.now()`), forces a progress 0, reads the input (`csvText`: string as-is, `Blob.text()`), runs `parseSeriesCsv(text, onProgress, onPartial)` and posts one result or `{ ok: false, message }`. The parser calls `onProgress` per row step and `onProgress(1)` at the end, but the worker drops any post within `PROGRESS_INTERVAL_MS` (100 ms) of the last, so 100 % is posted only if enough time has passed; `onPartial` fires once with the first `PARTIAL_ROWS` (5 000) kept rows when the file has more. `parseCsvAsync` handles progress / partial / result in any order (it ignores everything after settling). See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** pin the real worker's message protocol in a fast, deterministic node test; keep the fake from promising more than the worker does.
**Non-Goals:** testing `parseSeriesCsv`'s rules (own tests); a browser-level worker test (the e2e case stays the one real-thread check); changing the worker's throttle or protocol.

## Decisions

- **Run the module in node, not jsdom or a real `Worker`.** `vi.stubGlobal('self', { postMessage: spy })`, then `await import('./parseCsv.worker')` once (`beforeAll`); the handler keeps no state between messages, so one import serves every case, with the spy reset per test. Alternatives: `@vitest/web-worker` (a new dev dependency for one file) or a Playwright-only check (slow, and can't see individual messages).
- **Control time, not the parse.** The throttle reads `performance.now()`. Two clocks via `vi.spyOn(performance, 'now')`: an advancing clock (+`PROGRESS_INTERVAL_MS` per call) so every whole-percent change is posted — the case that checks percents are whole, non-decreasing, end at 100 here, and come before the result; and a frozen clock, where only the forced 0 is posted — the case that pins "100 is not guaranteed". No fake timers needed: the handler only awaits `csvText`.
- **Messages read from the spy's calls, in order.** Assertions on the sequence shape (first `{ progress: 0 }`, last a result, exactly one result, partial count), not on exact percent lists, so a parser change in step size doesn't break the test.
- **Partial needs > 5 000 rows.** `rowsCsv(PARTIAL_ROWS + 1)` from `parseWorker.fixture.ts` (~1.4 MB string; one parse, shared by the partial cases). Without `partial: true` the same input sends no partial; with it, a file of `PARTIAL_ROWS` rows or fewer sends none.
- **Clone safety.** `structuredClone(result)` deep-equals the result for a valid file with warnings and notices: catches a future `Map` / class instance / function in `ParseResult` that `postMessage` would silently reshape or reject.
- **The fake stays scripted.** Store and `parseCsvAsync` tests drive UI states through `fakeParseWorker`'s `progress` list on purpose; making it parse-driven and timed would make them nondeterministic. It changes only where it overpromises: the default list becomes `[0, 40]` (no 100), and the header comment states the real order (0 first, percents interleaved with the partial, 100 not guaranteed) and points to the worker test as the contract. `parseCsvAsync.test.ts`'s `fake()` follows (it passes `[0, 40, 100]` and asserts it; it becomes `[0, 40]`).
- **e2e size measured, not assumed.** The case needs a file above the worker threshold (500 KB; 125 KB on a low-end device) and a chip that renders at least once. Try ~600 KB (`WORKER_MIN_CHARS` + 20 %): keep it and drop `test.slow()` only if 5 consecutive runs record the chip; else keep 5 MB. The "1 MB" comment is fixed either way.

## Risks / Trade-offs

- [The `self` stub leaks into other tests in the same worker thread] → `vi.unstubAllGlobals()` in `afterAll`; the file runs in node with nothing else needing `self`.
- [The 5 001-row parse slows the unit suite] → one shared parse (~a few hundred ms); measured during apply and noted in CHANGELOG.
- [A shorter e2e file parses before the chip renders] → the 5-run gate above; the fallback is today's size.
- [The test finds a real worker bug] → fixed in `parseCsv.worker.ts` with this test as the regression case.
