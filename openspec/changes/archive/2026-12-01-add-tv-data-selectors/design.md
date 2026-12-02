## Context

After `type-tv-data-state`, `useTvDataContext()` returns `TvDataState` (union on `status` + common `warnings`, `refetch`, `refresh`, `refreshing`, `loadedAt`) from one context. Consumers: `AppLayout` (title, warnings, Refresh button), the four pages (passing the value into `DataGate`). Derived lookups today: `findShow(data, id)` (`derive.ts`, linear, canonical-id regex; also `pageTitleFor`), `watchOrderNeighbors(data, tvId)` (`findIndex`), `buildSearchIndex(data)` (`showFilters.ts`, memoized per `ShowsPage` mount), `buildSuggestionIndex` (already a module `WeakMap` per data array). `useTvData` keeps the same `data` array when a refresh returns identical text.

## Goals / Non-Goals

**Goals:** O(1) id / position lookups computed once per data array; pages don't re-render on meta-only changes; a page can be rendered in a test with one call.

**Non-Goals:** an external store (`useSyncExternalStore`, Hooks P3); moving `similarShows` / `libraryRank` into the index (per-show, already memoized in the page); behavior changes.

## Decisions

- **Index** — `TvIndex = { byId: Map<number, TvSeries>; position: Map<number, number> /* 0-based CSV index */; search: Map<TvSeries, string> }`, built by pure `getTvIndex(data)` (`src/utils/tvIndex.ts`) cached in a module `WeakMap<TvSeries[], TvIndex>` (the `suggestions.ts` pattern) — so an unchanged refresh (same array) and any caller get the same object without provider state. `search` is today's `buildSearchIndex` body, moved; `buildSearchIndex` stays exported as `(data) => getTvIndex(data).search` so `filterShows`' no-index path keeps working.
  - Alternative: compute in the provider with `useMemo` — rejected: a pure cached getter also serves `pageTitleFor` and tests without the provider.
- **Lookups** — `findShow(data, id)` (canonical-id regex kept, then `getTvIndex(data).byId.get`), `watchOrderNeighbors(data, tvId)` (`position`) and `buildSearchIndex(data)` (`search`) keep their signatures and read the cached index — the cache makes passing an index around unnecessary, and `pageTitleFor` / existing tests stay unchanged.
- **Two contexts** — `TvDataContext` value: `TvDataValue = { status: 'loading', refetch } | { status: 'error', error, refetch } | { status: 'ready', data, index, refetch }`; `TvMetaContext` value: `{ warnings, loadedAt, refreshing, refresh }`. The provider splits `useTvData()`'s result into two `useMemo`s with exact deps, so a `refreshing` / `loadedAt` change produces a new meta object only. `refetch` is stable (`useCallback`), so the data value changes only with status / data / error.
- **Hooks** (`src/context/useTvDataContext.ts`, component-free, both throw outside the provider): `useTvData()` → `TvDataValue` (the old `useTvDataContext` name kept as an alias during the change, removed at the end), `useTvMeta()`, `useTvWarnings()` (= `useTvMeta().warnings`), `useShow(id)` → `{ status: 'loading' } | { status: 'error'; error } | { status: 'not-found' } | { status: 'found'; show }` from `useTvData()` + `findShow`. The hook `useTvData` in `src/hooks/` (the fetch lifecycle) is renamed `useTvDataSource` to free the name.
- **Shell** — `AppLayout` reads `useTvData()` only for the title (status + index) and `useTvMeta()` for the banner / Refresh button. A refresh with unchanged text re-renders the shell (meta) but no page.
- **Show Detail** — `useShow(id)` for the lookup; still gates through `DataGate` for skeleton / error; `data` for `similarShows` / `libraryRank` / `bestShowMatches` comes from the ready value.
- **Test helper** (`src/context/tvData.fixture.tsx`): `makeTvDataValue({ rows } | { status: 'loading' } | { status: 'error', error })`, `makeTvMeta(partial)`, `TvDataTestProvider`, and `renderWithTvData(ui, { rows?, status?, route?, path? })` = `AppThemeProvider` + both contexts + `createMemoryRouter` (route path pattern + initial entry). Rows default to `parseSeriesCsv(VALID_CSV)`; `makeSeries` for custom rows. First page tests (jsdom): Show Detail `/shows/1` found (title, Open on TMDB href) and `/shows/999` not found; Dashboard with `[]` → empty state. Kept few — antd imports are slow (see the `App.test` note).

## Risks / Trade-offs

- [`WeakMap` cache + mutated arrays] → data arrays are never mutated (CLAUDE.md, sorts copy); a test asserts `getTvIndex(data) === getTvIndex(data)`.
- [Rename churn (`useTvData` hook → `useTvDataSource`)] → one commit, `tsc -b` finds every import.
- [Two providers nest in the wrong order] → one `TvDataProvider` renders both; tests use the same helper.
