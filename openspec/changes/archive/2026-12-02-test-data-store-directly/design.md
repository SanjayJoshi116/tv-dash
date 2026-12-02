## Context

`createTvDataStore()` (`src/data/tvDataStore.ts`) is a plain external store: `subscribe` / `getSnapshot` / `start` / `stop` / `dispose`. `start()` bumps `run`; `stop()` sets `active = false` and cancels the resource; the boot's `isActive()` and `switchToSiteData` compare `run`. Only `useTvDataSource` (StrictMode unmount + remount) ever calls `stop()` then `start()` again. `TvDataProvider` tests already use `createTvDataStore()` + `dispose()`. `useTvDataSource.test.ts` uses `renderHook` + `waitFor` on `result.current`, `fakeResponse`, `deferredFetchResponse`, `fakeHandle`, `bigCsv`, a fake worker; `useTvDataSource.localQueue.test.ts` partially mocks `../utils/csvCache`.

## Goals / Non-Goals

**Goals:** every behavior the hook tests pin is pinned on the store directly; no test-only lifecycle in production code; one copy of each fake.

**Non-Goals:** changing store behavior or the staleness checks beyond removing `run` (that's `one-store-epoch`); changing `TvDataProvider`.

## Decisions

- **Test harness:** a small `storeHarness()` in the new test file (or `tvDataStore.fixture.ts` if two files need it): `const store = createTvDataStore(); store.start()`; `state()` = `store.getSnapshot()`; `waitForState(pred)` = vitest `vi.waitFor(() => expect(pred(state())).toBe(true))` (no React, no jsdom needed except where `File` / `Worker` / `indexedDB` stubs need globals — keep `// @vitest-environment jsdom` only where required); `afterEach(() => store.dispose())`. Alternative — `renderHook(() => useSyncExternalStore(...))`: keeps React in the loop for nothing; rejected.
- **What the "after unmount" tests become:** "refetch after unmount is a no-op" / "openFile after unmount → superseded" become "after `dispose()`". `dispose()` keeps `active = false` + `disposed = true`; `set()` already ignores a disposed store. The StrictMode restart case (a boot from an earlier run must not publish) disappears with `run` — it can't happen without `stop()`.
- **Removing `run`:** `start()` stays idempotent (`if (active || disposed) return`); boot's `isActive` becomes `active && generation === bootGeneration`; `switchToSiteData`'s `switchRun` goes. `stop()` folds into `dispose()`.
- **Fixtures:** `csvFetch.fixture.ts` — `fakeResponse(body, { status, statusText, headers })` (a real `Response` where jsdom/node has one), `deferred<T>()` (`{ promise, resolve, reject }`), `stubFetch(...responses | handler)` returning the `vi.fn` with recorded `RequestInit`s. `bigCsv(rows?)` (≥ `WORKER_MIN_CHARS`) and `fakeParseWorker({ progress?: number[]; hold?: boolean })` (a `Worker`-shaped class that runs `parseSeriesCsvSteps` and posts progress / result, `release()` when held) beside the parser fixtures. Fixture files are `*.fixture.ts` (not picked up by `include`), like the existing ones.
- **Order of work:** port test by test with the hook still present (both suites green), then delete the hook and `stop` / `run`, then switch the other test files to the fixtures.

## Risks / Trade-offs

- [A behavior pinned only through React timing (e.g. `act` flushing) gets lost in the port] → port 1:1 by test name; compare test counts before / after (the hook file's `it` count = the store files' minus deliberate removals, listed in the task).
- [`e2e/data-source-follow.spec.ts` mentions the hook only in a comment] → comment update only.
