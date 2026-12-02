## Why

`TvDataProvider` publishes the store *and* two hand-memoized contexts derived from its snapshot: the data context (`status` / `data` / `error` / `refetch`) and the meta context (twelve fields, each listed again in the provider's destructure, the `useMemo` and its deps — on top of `Fields` and `getSnapshot` in the store). Adding a meta field means editing four lists, and the test fixture fabricates a fixed store *plus* both context values that must agree with it. `useShow` and `useOpenProgress` already read the store through `useStoreSelector`. Fourth of seven sequential changes from `IDEAS.md` → Hooks; covers P2 "`useTvData()` / `useTvMeta()` as store selectors".

## What Changes

- `useTvData()` and `useTvMeta()` become selectors over the store (`useStoreSelector` with a shallow-equal comparison): same return types, same re-render rules (a background refresh's spinner or an unchanged CSV's new `loadedAt` still re-renders no page).
- `TvDataContext` and `TvMetaContext` are removed; `TvDataProvider` provides only the store (plus its effects: start, refresh on visible, dev CSV reload).
- The test fixture supplies one fixed-snapshot store; `renderWithTvData` / `TvDataTestProvider` keep their signatures.
- No user-visible behavior changes (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none — internal refactor -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/context/useTvDataContext.ts` (contexts removed; `useTvData` / `useTvMeta` selectors; `shallowEqual` helper, e.g. `src/utils/shallowEqual.ts`), `src/context/TvDataProvider.tsx` (memo + two providers gone), `src/context/tvData.fixture.tsx` (`createFixedStore(value, meta)` builds the one snapshot; no context providers).
- Tests: `TvDataProvider.test.tsx` (an unchanged refresh re-renders a `useTvMeta` consumer but not a `useTvData` consumer — the existing assertion, now via selectors), `useStoreSelector.test.ts` (shallow equality), page tests unchanged.
- Docs: `Claude_History.md` + `CLAUDE.md` if a rule changed (Data flow: two contexts → two selectors; context module paragraph), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, version 0.4.92.
