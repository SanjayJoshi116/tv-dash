## Context

`loadedAt` = the publish's `at`. For site loads / refreshes it is `Date.now()` taken in `csvResource.ts` (`parseNew`); the saved copy uses `savedAt`, a local file `Date.now()` in `openFile`, the demo `Date.now()` at boot. Two tests sleep `setTimeout(r, 5)` between the first load and a refresh, then assert `loadedAt` grew.

## Goals / Non-Goals

**Goals:** those two tests are exact and wait for nothing.

**Non-Goals:** an injectable clock in production code; fake timers for the whole file (the store's real IndexedDB / worker fakes rely on real timers).

## Decisions

- **`vi.setSystemTime` without fake timers:** Vitest then mocks only `Date` — `setTimeout`, promises and fake-indexeddb keep running normally. Before the refresh: `vi.setSystemTime(firstLoaded + 1000)`; assert `loadedAt === firstLoaded + 1000`. `afterEach` already restores mocks; add `vi.useRealTimers()` there (it also resets the mocked date).
- **Why not a `now` option:** the site's `at` comes from the CSV resource; an option would have to reach `createCsvResource` and every `Date.now()` in the store — production surface for two tests. The idea listed both; the test-side fix is the smaller one.

## Risks / Trade-offs

- [A mocked `Date` leaking into later tests] → `vi.useRealTimers()` in the file's `afterEach`.
- [`performance.now()` (load timing) isn't mocked] → unaffected; those tests don't assert durations.
