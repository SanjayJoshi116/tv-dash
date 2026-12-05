## Context

`refreshLocal()` re-reads the handle when `lastModified` changed; `DataSourceButton` calls it from `useOnVisible`. `FileSystemObserver` (Chromium 129+ origin trial / shipped later) calls back with change records for observed handles.

## Decisions

- **Wrapper `observeFile(handle, onChange): (() => void) | null`** in `src/utils/fileObserver.ts`: returns null when `globalThis.FileSystemObserver` is missing or `observe()` rejects (permission). Own minimal types; no `any`.
- **Owned by the store**, not a component: started when `source.kind === 'local' && follow === 'active' && handle`, stopped on any change of that (one `syncObserver()` called from `changeSource` / `setFollow` / `dispose`). Its callback captures `epoch.signal` and ignores events after abort.
- **Debounce**: changes coalesce for `TIMING.fileObserveDebounce` (~500 ms, in constants); then `refreshLocal()`. This is store-internal timing, not a save — not covered by `useDebouncedSave`; implemented with an `AbortSignal`-aware timer helper (cleared on abort), not a bare `setTimeout` in components.
- **Toast**: the store can't toast; it exposes the result via the existing `lastChange` meta (load-change-diff) and the `DataSourceButton` announces a re-read when `lastChange.origin === 'local'` changes — one announce path for both visibility and observer re-reads.
- **`errored` / `unknown` records** → `refreshLocal()` (it handles moved / deleted).

## Risks / Trade-offs

- [Mid-write reads] → debounce + `shrink-guard`; a parse error on a half-written file is reported like a re-read failure today (keeps data).
- [API shape changes] → feature-detected wrapper is the one place to adapt.

## Notes from apply (0.4.200)

- The observation is kept per handle, not per epoch: a re-read publishes through `commitOpen`, which is a source choice (new epoch) for the same handle — an epoch-bound watch would stop after the first change.
- `syncObserver()` hooks into `set()` (any patch with `source`) instead of each call site: `publish(…, { source })`, `changeSource`, `setFollow` and the switch all go through it.
- The debounce lives in `observeFile` (cleared on stop), not in the store.
- Watch-started re-reads that fail stay silent (the data is kept); updates are announced from `lastChange`, which also covers a held re-read loaded anyway (0.4.198).
- e2e: added a case to `data-source-follow.spec.ts` with a stubbed `FileSystemObserver`; the spec's existing update message expectation was stale since 0.4.197 and is updated.
