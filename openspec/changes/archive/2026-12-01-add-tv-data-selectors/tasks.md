## 1. Index

- [x] 1.1 `src/utils/tvIndex.ts`: `getTvIndex(data)` (`byId`, `position`, `search`), `WeakMap` cache + tests (same object per array, duplicates impossible after parse, search text = old `buildSearchIndex`)
- [x] 1.2 `findShow(data, id)`, `watchOrderNeighbors(data, tvId)`, `buildSearchIndex(data)` read the cached index (signatures unchanged, so `pageTitleFor` and the existing tests stay as they are)

## 2. Contexts and hooks

- [x] 2.1 Rename hook `src/hooks/useTvData.ts` → `useTvDataSource.ts` (+ test file)
- [x] 2.2 `TvDataContext` (status / data / index / error / refetch) + `TvMetaContext` (warnings / loadedAt / refreshing / refresh); provider splits with exact-dep memos
- [x] 2.3 `useTvData()`, `useTvMeta()`, `useTvWarnings()`, `useShow(id)` (throw outside the provider); remove `useTvDataContext` once callers moved
- [x] 2.4 `AppLayout` (title from data context, banner + Refresh from meta), `DataGate` on `TvDataValue`, pages on `useTvData()`; Show Detail on `useShow`; Shows search uses the shared index

## 3. Test helper + page tests

- [x] 3.1 `src/context/tvData.fixture.tsx`: `makeTvDataValue`, `makeTvMeta`, `TvDataTestProvider`, `renderWithTvData` (theme provider + memory router)
- [x] 3.2 Page tests: Show Detail found / not found, Dashboard empty library
- [x] 3.3 Provider test: an unchanged refresh changes the meta value only (data value identity kept); a changed one changes both

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test` (incl. `App.test.tsx`), `npm run build`, `npm run e2e`
- [x] 4.2 `CLAUDE.md` (data flow: two contexts, hooks, index, test helper; component exception list), `IDEAS.md` (remove the four ideas), `CHANGELOG.md`, `features.txt` header, version 0.4.67
