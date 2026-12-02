## Context

`getBreakpointStore(queries)`: returns `NO_MATCH_MEDIA_STORE` without `matchMedia`; else a `WeakMap<MatchMedia, Map<key, store>>` lookup, creating `createBreakpointStore(queries, q => mm.call(window, q))`. Tests stub `matchMedia` with `vi.stubGlobal` per case (some through `stubMatchMedia`, some by hand), and the WeakMap makes each stub get fresh stores.

## Goals / Non-Goals

**Goals:** production cache = one map by query key; tests reset explicitly.

**Non-Goals:** changing the store's behavior (lazy lists, refresh on first subscribe, frozen snapshots).

## Decisions

- **Cache:** `const stores = new Map<string, BreakpointStore>()`. The `matchMedia` check (`typeof window.matchMedia !== 'function'` → `NO_MATCH_MEDIA_STORE`) stays on each call and is not cached, so a test without `matchMedia` still gets the no-match store.
- **Binding:** the created store calls `window.matchMedia(q)` at list-creation time (it's already lazy — `getLists()`), not a captured `mm`. With the reset in every stub, a store never outlives its stub.
- **Reset:** `export function resetBreakpointStores(): void` — comment "tests only"; clears the map. Lives next to the cache (same pattern as `resetMilestones` in `loadTiming.ts`).
- **Fixture:** `stubMatchMedia()` calls `resetBreakpointStores()` before stubbing. Hand-rolled stubs move to the fixture where its shape fits (one shared state for every query); `useBreakpoints.test.ts`'s per-query fake keeps its own stub and calls the reset in `beforeEach`.

## Risks / Trade-offs

- [A test stubs by hand and forgets the reset → a stale store from an earlier test] → grep every `stubGlobal('matchMedia'` in the task list; a stale store would show as wrong column counts, which those tests assert.
- [Store bound lazily to `window.matchMedia` rather than captured] → in production `window.matchMedia` never changes; no difference.
