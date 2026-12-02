## Why

`selectMeta` (`src/context/useTvDataContext.ts`) rebuilds an object from the snapshot on every snapshot change (`Object.entries` → filter → `fromEntries`) and shallow-compares ~12 keys — `openProgress` ticks during a big file parse included. Nothing re-renders, but every tick allocates and compares for each `useTvMeta` consumer. The store already knows when a meta field changed. Sixth and last of six sequential changes from `IDEAS.md` → Hooks; covers P3 "Meta as its own object in the store". Builds on `store-lifecycle-on-epoch` and `publish-without-input-checks` (same file regions).

## What Changes

- The store keeps the meta value (`TvMetaValue`: warnings, refreshing, loadedAt, revalidateFailed, loadTiming, source, opening + the stable actions) as one object, replaced only when one of its fields changes.
- The snapshot carries it as `meta` (flat fields stay, so `useTvData`, tests and pages are unaffected).
- `selectMeta` = `s => s.meta`; `useTvMeta` compares with `Object.is`. `NOT_META` goes; which fields are meta is decided once, in the store, by the `TvMetaValue` type.
- No user-visible behavior changes (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none — internal refactor -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/data/tvDataStore.ts` (`set()` / `getSnapshot`), `src/context/useTvDataContext.ts` (`TvDataState.meta`, `selectMeta`, `useTvMeta`), fakes that build a `TvDataState` by hand (`tvData.fixture.tsx`, `pageTest.fixture.ts`).
- Tests: store test — an `openProgress` tick keeps `snapshot.meta` identical, a `refreshing` change replaces it; existing `useTvMeta` re-render tests unchanged.
- Docs: `Claude_History.md` (Data store: selectors), `CLAUDE.md` selector line if it changes ("shallow-equal" → meta by identity), `IDEAS.md` (Hooks section empty again; update "Last updated"), `CHANGELOG.md`, `features.txt`, version 0.4.101.
