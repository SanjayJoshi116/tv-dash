## Context

The store snapshot (`TvDataState`) is replaced only on a change and carries stable action functions. `TvDataProvider` reads it with `useSyncExternalStore`, then `useMemo`s `TvDataValue` (on `status` / `error` / `data` / `refetch`) and `TvMetaValue` (twelve fields). `useStoreSelector(store, select, isEqual)` (`src/hooks/useStoreSelector.ts`) keeps the last selection while `isEqual` holds. Context defaults are `null` and the hooks throw outside the provider; `TvDataStoreContext` already exists.

## Goals / Non-Goals

**Goals:** one published thing (the store); `useTvData` / `useTvMeta` with identical types and re-render behavior; no field listed twice outside the store.

**Non-Goals:** changing `TvDataValue` / `TvMetaValue` shapes or consumers; removing `TvDataStoreContext` (it's how selectors find the store).

## Decisions

- **Selectors:** module-level `selectData(s): TvDataValue` (by `status`: `{ status, refetch }` / `+ error` / `+ data`) and `selectMeta(s): TvMetaValue` (`const { status, data, error, refetch, openProgress, ...meta } = s` — rest-spread, so a new store field reaches meta without another list; `openProgress` stays out as today). Both compared with `shallowEqual` (own enumerable keys, `Object.is` per value). Because the snapshot's actions are stable and arrays (`data`, `warnings`) keep identity when unchanged, shallow equality reproduces the memo deps exactly.
- **Throw outside the provider:** `useTvData` / `useTvMeta` read `TvDataStoreContext` and throw the same messages when it's `null`.
- **Fixture:** `createFixedStore(value, meta)` already builds a `TvDataState` from both; `TvDataTestProvider` renders only `TvDataStoreContext.Provider`. Memoized on `[value, meta]` as today, so a test re-rendering with a new `meta` gets a new store (selectors re-run on store change — `useStoreSelector`'s `getSelection` depends on `store`).
- **Alternative** — keep the contexts but generate the memo from a field list: still two published values and a fixture that must agree; rejected.

## Risks / Trade-offs

- [`selectMeta` rest-spread lets a large or fast-changing field into meta unnoticed] → `TvMetaValue` is still an explicit type (`Omit<TvDataCommon, …>`); the excess property wouldn't type-check against a narrower type, and `TvDataProvider.test` pins that `openProgress` steps don't re-render a meta consumer.
- [Many selector subscriptions instead of one context] → seven consumers; each is one `useSyncExternalStore` — same cost class as today's context propagation.
