## 1. Store

- [x] 1.1 `src/hooks/useStoreSelector.ts` + test (stable snapshot no re-render, selector equality, unsubscribe on unmount)
- [x] 1.2 `src/data/tvDataStore.ts`: `createTvDataStore(deps)` with the source-switching logic moved from `useTvDataSource` (saved copy, site resource, local file + queue, demo, follow / reconnect, generations), immutable snapshots with reused halves, idempotent `start`, `dispose`
- [x] 1.3 Pure `src/utils/reuseRows.ts` + test (equal row → previous object, any field / list element changed → new, new / removed ids, order follows the new data, all equal → previous array); applied on publish
- [x] 1.4 ~~Port `useTvDataSource.test.ts` to the store~~ — revised during apply: `useTvDataSource()` became a component-owned store (`createTvDataStore`, start on mount / stop on unmount), so the existing test file drives the store unchanged; the store got `stop()` (an unmount) next to `dispose()`

## 2. Wiring

- [x] 2.1 `useTvDataContext.ts`: store context; `useTvData` / `useTvMeta` / `useShow` via `useStoreSelector` (still throw outside the provider)
- [x] 2.2 `TvDataProvider store`: provides it, calls `start()` (idempotent), keeps `useRefreshOnVisible` + the dev `tvdash:csv` listener
- [x] 2.3 `main.tsx`: start the singleton after `consumeResetParam()` and before `createRoot`
- [x] 2.4 `tvData.fixture.tsx`: `createFixedStore`; `renderWithTvData` API unchanged; every page test green

## 3. Re-render checks

- [x] 3.1 `TvDataProvider.test.tsx`: unchanged refresh → no page re-render; a `useShow(id)` consumer isn't re-rendered when a refresh changes another show only (its row object reused — render counter), and is re-rendered when its own row changes

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test` (incl. `App.test.tsx` before and after), `npm run build`, `npm run e2e`, `npm run e2e:pwa`, `npm run e2e:subpath` — done 2026-12-02: lint + build clean, 1268 unit, 321 e2e, 5 PWA, 9 sub-path
- [x] 4.2 `CLAUDE.md` (Architecture: provider stack, data flow, store, fixtures), `IDEAS.md` (remove the P3 idea), `CHANGELOG.md`, `features.txt` header, version 0.4.86
