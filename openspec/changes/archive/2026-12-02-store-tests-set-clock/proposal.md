## Why

Two store tests (`refresh with an unchanged CSV`, `conditional refresh`) still sleep 5 ms before a refresh, only so `Date.now()` moves on and the new `loadedAt` is visibly later than the first. A sleep that small is a guess (a coarse clock could still tie), and it's the last fixed wait in the store tests that isn't a macrotask hop. Second and last of two sequential changes from `IDEAS.md` → Hooks; covers P3 "An injectable clock for the store". Builds on `fence-test-only-helpers`.

## What Changes

- Those tests move the clock explicitly with `vi.setSystemTime(first + 1000)` (Vitest mocks `Date` without fake timers) and assert the exact new `loadedAt`; `vi.useRealTimers()` in `afterEach` restores it.
- No `now` option on `createTvDataStore()`: `loadedAt` for site loads comes from `csvResource.ts` (`at: Date.now()`), so a store clock would have to be threaded through the resource too — production plumbing for two tests. Recorded in the design.
- No production code change; no user-visible change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none — tests only -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/data/tvDataStore.test.ts` only.
- Docs: `Claude_History.md` (Tests), `IDEAS.md` (remove the idea; Hooks has no open ideas), `CHANGELOG.md`, `features.txt`, version 0.4.103.
