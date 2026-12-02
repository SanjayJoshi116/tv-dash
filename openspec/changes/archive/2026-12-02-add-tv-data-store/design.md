## Context

`TvDataProvider` calls `useTvDataSource()` and splits the result into the data context (`status` / `data` / `error` / `refetch`) and the meta context (`warnings`, `loadedAt`, `refreshing`, `refresh`, `revalidateFailed`, `source`, `opening`, file actions), each memoized on its fields. `useShow(id)` = `useTvData()` + `findShow` (O(1) via `getTvIndex`). The boot runs in a mount effect guarded by `generationRef` / `active`; StrictMode's mount → unmount → mount aborts and restarts it. `main.tsx` calls `consumeResetParam()` before `createRoot`. After `extract-csv-resource`, the site-CSV lifecycle is a plain `createCsvResource` object.

## Goals / Non-Goals

**Goals:** state outside React with selector subscriptions; load starts before the first render; same public hooks.

**Non-Goals:** a state library (no new dependency); moving `PersonalProvider` or theme state into stores; changing any loading rule.

## Decisions

- **Factory + app singleton.** `createTvDataStore({ fetch, csvUrl, readCachedCsv, …, now })` returns `{ getSnapshot, subscribe, start, dispose, actions }`; `tvDataStore` (module) is created lazily and `start()`ed in `main.tsx` after `consumeResetParam()` (the reset must clear the saved copy's database before the store reads it). Tests create their own instances — no module state shared between tests, no reset hook. Alternative — module-level state with a test reset function: easy to leak between tests; rejected.
- **Snapshot = one immutable object** `{ data: TvDataValue-shaped part, meta: … }`, replaced on every change (never mutated), with unchanged sub-objects reused — so `getSnapshot` is referentially stable between changes (a `useSyncExternalStore` requirement) and the existing "unchanged refresh changes only meta" guarantee carries over by construction.
- **`useStoreSelector(store, select, isEqual = Object.is)`** — `useSyncExternalStore` with a memo of `(snapshot, selection)` in a ref, so a selector returning a fresh object (`useShow`'s `{ status: 'found', show }`) re-renders only when `isEqual` says it changed. `useShow` compares `status` + `show` identity. Alternative — `use-sync-external-store/with-selector`: an extra package for ~20 lines; rejected.
- **Row reuse on publish.** A changed CSV parses into all-new row objects, so a selector keyed on identity would still fire everywhere. On publish, a row whose fields all equal the previous data's row with the same `tvId` (shallow compare; list fields compared element-wise) keeps the previous object — `useShow` consumers, memoized `ShowCard`s and per-row memos skip unchanged shows. The array itself is new whenever anything changed, so data-keyed memos and `getTvIndex` behave as today. Pure helper `reuseRows(prev, next)` in `utils/`.
- **Provider stays.** `TvDataProvider store={tvDataStore}` puts the store (stable) in one context; `useTvData` / `useTvMeta` select their halves and still throw outside the provider. `useRefreshOnVisible` and the dev HMR listener stay in the provider, calling `store.actions.refresh`.
- **StrictMode:** `start()` is idempotent and is not tied to a component, so the double effect no longer restarts the boot; `dispose()` exists for tests only.
- **Fixtures:** `renderWithTvData` builds `createFixedStore(value, meta)` (snapshot never changes, actions are the given spies) — `makeTvDataValue` / `makeTvMeta` unchanged.

## Risks / Trade-offs

- [Porting ~600 lines of `useTvDataSource.test.ts` from `renderHook` to a store] → resolved during apply without a port: `useTvDataSource()` is kept as a thin component-owned store (start on mount, `stop()` on unmount — a restartable stop, so StrictMode's remount works), so the same tests drive the store. The store uses `createCsvResource` directly; `useCsvResource` stays as the hook form for components.
- [The load starting at import time in tests that import `main.tsx`] → none do; `App.test.tsx` renders `<App />` with the provider, which starts the singleton if not started — `start()` is also called from the provider's effect (idempotent), so `App` works without `main.tsx`.
- [Earlier start + `?reset`] → ordering pinned in `main.tsx` and covered by e2e `data-cache.spec.ts` (`?reset` → skeleton).
