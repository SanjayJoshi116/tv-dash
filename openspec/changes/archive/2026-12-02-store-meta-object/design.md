## Context

`Fields` holds every published field. `getSnapshot()` builds `{ ...common, status, data | error }` with `common` = meta fields + `openProgress` + actions. `useTvMeta` = `useStoreSelector(store, selectMeta, shallowEqual)`, where `selectMeta` filters out `NOT_META` keys.

## Goals / Non-Goals

**Goals:** `useTvMeta`'s selector does no allocation and an `Object.is` compare; the meta object's identity changes exactly when a meta field changes.

**Non-Goals:** removing the flat fields from the snapshot; changing `useTvData`.

## Decisions

- **Meta keys (as built):** `META_FIELD: Record<keyof Fields & keyof TvMetaValue, true>` — a field added to both `Fields` and `TvMetaValue` must be listed or the build fails; `getMeta()` builds the object typed as `TvMetaValue` (fields + `metaActions`), so a missing field fails too. This replaces `NOT_META`'s "everything except" rule.
- **When to rebuild:** `set()` already finds changed keys; if any changed key is in `META_KEYS`, `meta = null` (rebuilt lazily in `getSnapshot`, like `snapshot`). `openProgress` / `data` / `loading` / `error` changes leave it.
- **Actions in meta:** the stable `actions` object's members (`refresh`, `openFile`, `switchToSiteData`, `refreshLocal`, `reconnect`) are spread in once per rebuild.
- **Snapshot:** `{ ...common, meta, status, ... }` — `meta` is the same object across snapshots until invalidated.
- **Hook:** `useStoreSelector(store, selectMeta)` — `selectMeta = s => s.meta`, compared with the default `Object.is`.
- **Fakes:** `createFixedStore` adds `meta` (it already gets the meta value); tests that cast partial snapshots (`OpenProgressChip.test.tsx`) or spread a real one need nothing.

## Risks / Trade-offs

- [A new meta field added to `Fields` but not `META_FIELD`] → the `Record` type fails the build.
- [Hand-built fake states without `meta`] → TypeScript requires it on `TvDataState`; the one fixture that builds states adds it.
