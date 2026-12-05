## Context

`parseCsvAsync(input, { onStrategy, onProgress })` creates one short-lived worker per parse at ≥ `workerThreshold()` and terminates it when it answers. `openFile` builds `linked = anySignal(epoch.signal, mine.signal)` but only checks it after the parse.

## Decisions

- **`ParseCsvOptions.signal?: AbortSignal`**: already aborted → reject at once (no worker created); `abort` event → `worker.terminate()`, remove listeners, reject with `new DOMException('Aborted', 'AbortError')`. Listener removed on normal settle (no leak).
- **Main-thread path** (below threshold): the parse is fast; check `signal.aborted` before starting and after finishing only (no chunking added — out of scope; streaming is `src/workers/` P2).
- **Store**: `openFile` passes `linked.signal`; the catch distinguishes abort (`superseded()` true → `overtaken()`), so an abort never becomes `failed`. `apply` gets a `signal` param instead of `isStale` (it was `() => signal.aborted` at every call site) — fits the one-idiom rule.
- **No new error stage**: aborts never reach `TvDataError`.

## Risks / Trade-offs

- [Terminate during the worker's `File` read] → harmless; the worker owns the read.
- [Abort racing the result message] → settle-once guard (first of result / abort wins).

## Notes from apply (0.4.199)

- `apply` returns false on an abort instead of letting the `AbortError` through: the boot's catch blocks treat any throw as a broken text and delete the saved copy / remembered file.
- `startSite` takes the signal too (it derived `isActive` from one at every call site).
- First test run: the worker-abort cases in `parseCsvAsync.test.ts` hadn't stubbed the global `Worker` (node has none), so they took the main-thread path; they stub it now.
- The site CSV resource's parse is not given a signal: out of this change's scope (its staleness is the resource's own, and the site CSV is the "load", not an open).
