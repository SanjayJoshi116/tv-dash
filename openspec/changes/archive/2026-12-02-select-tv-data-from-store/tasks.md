## 1. Selectors

- [x] 1.1 `shallowEqual` helper + unit test (same keys / values, extra key, `Object.is` NaN / ±0, non-objects)
- [x] 1.2 `selectData` / `selectMeta` in `useTvDataContext.ts`; `useTvData` / `useTvMeta` = `useStoreSelector(store, select, shallowEqual)`, throwing outside the provider
- [x] 1.3 Remove `TvDataContext` / `TvMetaContext`; `TvDataProvider` provides only the store (effects unchanged)

## 2. Fixture & tests

- [x] 2.1 `tvData.fixture.tsx`: `TvDataTestProvider` provides only the fixed store; `renderWithTvData` signature unchanged
- [x] 2.2 `TvDataProvider.test.tsx`: unchanged refresh → meta consumer re-renders, data consumer doesn't; changed data → both; `openProgress` step → neither; hooks throw outside
- [x] 2.3 All page / component tests green without edits (fix the fixture, not the tests)

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 3.2 `Claude_History.md` + `CLAUDE.md` if a rule changed (Data flow / Two contexts → selectors, Test helper), `IDEAS.md` (remove the P2 idea), `CHANGELOG.md`, `features.txt`, version 0.4.92
