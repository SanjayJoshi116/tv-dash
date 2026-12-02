## Context

Async work the store starts and doesn't return: the boot IIFE in `start()`, `startSite` from `switchToSiteData`, `queueLocal` ops (remember / delete local file), `writeCachedCsv` / `confirmCachedCsv` from `publish`. Tests wait for them with `setTimeout(r, 5 | 20 | 50)`.

## Goals / Non-Goals

**Goals:** one exact wait for "everything the store started has settled".

**Non-Goals:** waiting for the CSV resource's fetches (tests already await `refresh()` / snapshot changes); fake timers for the whole suite.

## Decisions

- **Tracking:** a `pending = new Set<Promise<unknown>>()` and `track(p)` that adds `p` and removes it on settle. Tracked: the boot task, `startSite` calls not awaited by a caller, every `queueLocal` op, the saved-copy write / confirmation.
- **`whenIdle`:** `while (pending.size) await Promise.allSettled([...pending])` — loops because a settled step may queue another (boot → startSite → refetch is resource-owned and not tracked). Never rejects.
- **On the interface:** `whenIdle` is a store method with a "tests only" comment rather than a separate test export, so `createTvDataStore()` tests and `renderWithTvData` reach it the same way. Cheap: one Set add/delete per tracked promise.
- **Which sleeps go:** those waiting for IndexedDB writes / superseded boots (lines ~833, 845, 868, 974 and the localQueue test's `pause`). The 5 ms sleeps before `refresh()` exist so `Date.now()` moves; they stay (or become `vi.setSystemTime`), noted in the task.

## Risks / Trade-offs

- [A tracked promise that never settles (hung IndexedDB) hangs a test] → `runTx` already has its own timeout and resolves null; the test's timeout reports it.
- [Production cost] → negligible; `whenIdle` is never called outside tests.
