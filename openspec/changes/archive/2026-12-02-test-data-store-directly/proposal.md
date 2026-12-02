## Why

`useTvDataSource()` — a component-owned store started on mount and stopped on unmount — exists only so the data-layer tests can `renderHook` it, and it is the sole reason `createTvDataStore()` has a restartable `stop()` and the `run` counter: the app's store is started once in `main.tsx` and never stopped. Every test of the store therefore goes through React and StrictMode semantics it doesn't need. The tests also build the same fakes several times: fetch responses four ways (`useTvDataSource.test.ts`, `csvResource.test.ts`, `csvFetch.test.ts`, `useTvDataSource.localQueue.test.ts`), the big-CSV generator and the fake parse worker twice. Second of seven sequential changes from `IDEAS.md` → Hooks; covers P2 "Test the store directly; drop the component-owned wrapper" and P3 "Shared data-layer test fixtures". Goes before `one-store-epoch` so that refactor lands on a store without `run` and with direct tests as its net.

## What Changes

- The data-layer tests drive `createTvDataStore()` directly (`start()`, snapshot waits, actions from the snapshot, `dispose()`), in `src/data/tvDataStore*.test.ts`.
- `useTvDataSource()` is deleted, and with it the store's `stop()` and the `run` counter; `dispose()` keeps its "everything after this is a no-op" contract.
- Shared fixtures: `src/utils/csvFetch.fixture.ts` (`fakeResponse`, `deferred`, a recording fake `fetch`) and, next to the parser fixtures, `bigCsv()` + `fakeParseWorker({ progress, hold })`; every data-layer test uses them.
- No user-visible behavior changes (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none — tests + internal API only -->

### Modified Capabilities
<!-- none -->

## Impact

- Removed: `src/hooks/useTvDataSource.ts`; `TvDataStore.stop`, `run` in `src/data/tvDataStore.ts`.
- Moved / rewritten: `src/hooks/useTvDataSource.test.ts` (~980 lines), `.demo.test.ts`, `.localQueue.test.ts` → `src/data/tvDataStore.test.ts`, `.demo.test.ts`, `.localQueue.test.ts`.
- New: `src/utils/csvFetch.fixture.ts`; `bigCsv` / `fakeParseWorker` in `src/utils/parseSeriesCsv.fixture.ts` (or a sibling `parseWorker.fixture.ts`); `csvResource.test.ts`, `csvFetch.test.ts`, `parseCsvAsync.test.ts` switch to them.
- `MAX_LOCAL_CSV_BYTES` re-export goes away (importers use `data/tvDataStore`). Comments naming `useTvDataSource` (`RefreshDataButton`, `useRefreshOnVisible`, `dataError`, `parseSeriesCsv.fixture`, `useTvDataContext`, `e2e/data-source-follow.spec.ts`) updated.
- Docs: `Claude_History.md` + `CLAUDE.md` if a rule changed (Data flow / State shape / Tests mention `useTvDataSource` throughout), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, version 0.4.90.
