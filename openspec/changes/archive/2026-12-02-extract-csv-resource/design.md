## Context

After the two earlier fetch changes, `useTvDataSource` holds: `fetchCsv` + `conditionalHeaders`, `controllerRef` (full load), `refreshRef` (`{ controller, promise }`), `validatorsRef`, `lastTextRef`, timeouts via `timeoutSignal`, the retry loop, error classification (`timedOut` / `HttpError` / `ParseStageError` / network), and — interleaved — `generationRef`, `openSeqRef`, `queueLocal`, `sourceRef`, handles, saved-copy boot and `publish`. Staleness is controller identity; `mountedRef` guards retained callbacks.

## Goals / Non-Goals

**Goals:** a URL-generic, separately tested fetch lifecycle; `useTvDataSource` reads as "which source, then publish".

**Non-Goals:** a second fetched file (the trigger the idea mentions — the abstraction should make it easy, not add it); the data store (`add-tv-data-store`, next); any behavior change.

## Decisions

- **Two layers.** `utils/csvFetch.ts` is plain async: one request, returns `{ kind: 'text', text, validators } | { kind: 'not-modified' }`, throws `HttpError` (incl. the HTML case). `createCsvResource<T>({ url, parse, onLoaded, onFailed, onUnchanged })` is a plain object (no React) that owns the lifecycle: controllers, retry loop, refresh de-dup, timeouts, a `disposed` flag (today's `mountedRef`), error classification into `TvDataError`, and `lastText` / `validators` (it is the only thing that needs them). `useCsvResource(opts)` is a thin wrapper: creates the resource once, keeps the callbacks current, `dispose()`s on unmount. Plain object first so `add-tv-data-store` (next) can use it outside React.
- **Callbacks, not state, out of the resource.** The resource doesn't hold `data` / `loading` / `error` — `useTvDataSource` does, because the local / demo / saved-copy paths set the same state. The resource reports `onLoaded(parsed, text, validators, at)`, `onFailed(error)`, `onUnchanged(at)`; returns `{ load(), refresh(): Promise<boolean>, cancel(), seed(text, validators) }` (`seed` = the saved copy's text + validators becoming "current" so the following `refresh()` revalidates them). Alternative — resource owns state and `useTvDataSource` derives from it: the non-site sources would have to write into the resource's state; rejected as backwards.
- **Parse stays injectable.** `parse: (text) => Promise<T>` (`parseCsvAsync` for TV data); a parse failure is classified `'parse'` by the resource, as now by stage.
- **Generation / supersede rules stay in `useTvDataSource`** — they're about choosing sources; the resource only knows "cancel" (`cancelSiteLoads` → `resource.cancel()`).
- **Regression net:** `useTvDataSource.test.ts` must pass without edits (it tests through `fetch` stubs, not internals). Lifecycle cases are duplicated in `csvResource.test.ts` against a trivial parser, so future changes to the resource don't need the whole data hook.

## Risks / Trade-offs

- [Callback identity churn re-subscribing effects] → the wrapper forwards the latest callbacks into the resource; the returned object is stable.
- [StrictMode mount → unmount → mount disposing the resource] → the wrapper creates the resource in an effect-safe way (created lazily, re-created after a dispose), matching today's per-effect controllers.
- [Subtle ordering: `publish` must set `validators` only after a successful parse] → stays inside the resource's success path, before `onLoaded`; covered by the existing "broken CSV is never recorded" tests.
