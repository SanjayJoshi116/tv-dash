## 1. Store

- [x] 1.1 `META_FIELD` record + `getMeta()` typed as `TvMetaValue` (compile-time completeness)
- [x] 1.2 `set()` invalidates `meta` only when a meta key changed; `getSnapshot()` rebuilds it lazily and puts it on the snapshot
- [x] 1.3 Store test: `openProgress` tick / `data` change keep `meta` identical; `refreshing` / `source` change replace it

## 2. Selector

- [x] 2.1 `TvDataState.meta: TvMetaValue`; `selectMeta = s => s.meta`, `useTvMeta` compares with the default `Object.is`; remove `NOT_META`
- [x] 2.2 Fixtures building a `TvDataState` by hand (`createFixedStore` in `tvData.fixture.tsx`) get `meta`
- [x] 2.3 Existing `useTvMeta` re-render tests green unchanged

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` (data-source)
- [x] 3.2 `Claude_History.md` (Data store: selectors), `CLAUDE.md` selector rule if changed, `IDEAS.md` (remove Hooks P3 meta idea; Hooks section has no open ideas; "Last updated" line), `CHANGELOG.md`, `features.txt`, version 0.4.101
