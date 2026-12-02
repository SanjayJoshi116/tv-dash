## Why

With the typed state from `type-tv-data-state` in place, the context still hands every page the whole value and each page rebuilds the same lookups: `findShow` scans the array (Show Detail and the page title, every render), `watchOrderNeighbors` does a `findIndex`, `ShowsPage` rebuilds the search index each time Shows mounts. Every context change also re-renders every page — including the two `refreshing` flips and the `loadedAt` update of a background refresh that changed nothing. And no page has a unit test, because each one needs the real provider plus a fetch mock. Second of six sequential Context changes; covers `IDEAS.md` → Context P1 "Shared derived indexes", P1 "Test provider helper", P2 "`useShow(id)` / small selector hooks", P2 "Split data vs meta contexts".

## What Changes

- The provider computes one index per loaded data array — show by id, watch-order position by id, search text by show — cached per array, so an unchanged refresh keeps it. Show Detail, the page title, watch-order navigation and the Shows search read it instead of scanning.
- The context is split in two: a **data** context (status, data, error, index, `refetch`) that pages subscribe to, and a **meta** context (warnings, `loadedAt`, `refreshing`, `refresh`) for the shell. A background refresh with an unchanged CSV no longer re-renders any page.
- Small selector hooks: `useTvData()` (data context), `useTvMeta()`, `useTvWarnings()`, and `useShow(id)` → `loading` / `error` / `not-found` / `found` with the show.
- A test helper renders any page or component with a given data state (`renderWithTvData(ui, { rows | status, route })`), plus the first page unit tests (Show Detail found / not found, Dashboard empty library).
- No user-visible behavior change.

## Capabilities

### New Capabilities
<!-- none — internal refactor (skip_specs) -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/context/` (two contexts, provider, hooks), new `src/utils/tvIndex.ts`, `src/utils/derive.ts` (`findShow` / `watchOrderNeighbors` on the index), `src/utils/showFilters.ts` (search index from the shared one), `src/utils/pageTitle.ts`, `src/components/AppLayout.tsx`, `src/components/DataGate.tsx`, `src/pages/*Page.tsx`.
- New `src/context/tvData.fixture.tsx` (test helper) + page tests; `useTvData.test.ts` / `derive.test.ts` / `showFilters.test.ts` adjusted.
- Docs: `CLAUDE.md` (data flow, the "only `AppLayout` calls the context" exception list), `IDEAS.md`, `CHANGELOG.md`, version 0.4.67.
