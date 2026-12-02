## Why

Data state lives in React (`useTvDataSource` inside `TvDataProvider`), so: the CSV request can only start after React has rendered the provider and run its effects (StrictMode runs that effect twice in development, which the hook has to defend against with generations and controller identity); and the selector hooks (`useShow(id)`, v0.4.67) re-render their component on every data-context change, even when the selected show is the same object. Eighth of nine sequential changes from `IDEAS.md` → Hooks; covers P3 "`useSyncExternalStore` data store". Builds on `extract-csv-resource`, whose plain `createCsvResource` the store uses outside React.

## What Changes

- The data state moves into a small store object (`subscribe` / `getSnapshot`, actions `refetch`, `refresh`, `openFile`, `switchToSiteData`, `refreshLocal`, `reconnect`), created and started once in `main.tsx` right after `?reset` is handled — so the CSV / IndexedDB reads begin before the first render.
- `TvDataProvider` hands the store down; `useTvData()`, `useTvMeta()` and `useShow(id)` read it through `useSyncExternalStore` with selectors, so a component re-renders only when its slice changes (a `useShow` consumer stays put when an unrelated refresh lands with the same row object).
- When a changed CSV is loaded, rows that didn't change keep their previous objects, so per-show consumers (Show Detail, memoized cards) skip re-rendering for shows that didn't change.
- Test fixtures (`renderWithTvData`, `makeTvDataValue`) build a store from a fixed value, so page tests keep their API.
- No user-visible behavior changes beyond the earlier start of the data request; this is a refactor (`skip_specs`), carrying no spec delta.

## Capabilities

### New Capabilities
<!-- none — refactor -->

### Modified Capabilities
<!-- none — refactor -->

## Impact

- New `src/data/tvDataStore.ts` (`createTvDataStore(deps)`, the app singleton `tvDataStore`), new `src/hooks/useStoreSelector.ts`; `src/hooks/useTvDataSource.ts` removed (its logic moves into the store) or reduced to a test-compat wrapper; `src/context/TvDataProvider.tsx`, `src/context/useTvDataContext.ts`, `src/main.tsx`, `src/context/tvData.fixture.tsx`; `useRefreshOnVisible` / the dev `tvdash:csv` listener call the store.
- Tests: `useTvDataSource.test.ts` ported to drive the store (`createTvDataStore` with injected `fetch` / IndexedDB / clock) — same cases; `useStoreSelector.test.ts`; `TvDataProvider.test.tsx` (unchanged refresh re-renders no page; `useShow` consumer not re-rendered for an unrelated change); all page tests green through the fixture; `App.test.tsx` (root smoke) before and after.
- Docs: `CLAUDE.md` (Architecture: provider stack, data flow, staleness rules), `IDEAS.md`, `CHANGELOG.md`, `features.txt` header, version 0.4.86.
