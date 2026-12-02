## Context

After `test-data-store-directly` the store has `active` (false only after `dispose`), `generation` (bumped by `openFile` success and `switchToSiteData`), `openSeq` (bumped per `openFile` start; `latest()` owns `opening` / `openProgress`), and `refreshLocal` / `reconnect` compare `fields.source` identity. The resource (`csvResource.ts`) already supersedes by controller identity and is `cancel()`ed by a file open. Boot captures `bootGeneration`; `openFile` captures `startGeneration` + `seq` and later `openGeneration` for the queued write.

## Goals / Non-Goals

**Goals:** one way to ask "still wanted?" — `signal.aborted`; the epoch is the only thing a source choice touches; overtaken results are a named status.

**Non-Goals:** changing which operation wins in any race (the existing tests define that); passing signals into IndexedDB or `file.text()` (they can't be cancelled; we only ignore their results).

## Decisions

- **Epoch:** `let epoch = new AbortController()`. `newEpoch()` aborts the current one and returns a fresh one. Called by: `openFile` *when it publishes* (as `++generation` does today — an open that's still reading doesn't cancel the site load; it only wins if it succeeds), `switchToSiteData`, `dispose`. Boot / `startSite` / `refreshLocal` / `reconnect` capture `epoch.signal` at their start. `resource.cancel()` stays with the epoch switch (one helper `chooseSource()` does both).
- **Open ordering:** `openController` — each `openFile` aborts the previous open's controller and makes its own, *linked* to the epoch at start (aborted when either aborts; a tiny `anySignal(a, b)` helper — not `AbortSignal.any`, same reason as `timeoutSignal`: fake timers / older engines). `superseded()` = `openSignal.aborted`; `latest()` = `openController === mine`.
- **`refreshLocal` / `reconnect`:** today they compare `fields.source !== src`, which also trips when a concurrent call only changes `follow` (`changeSource({...src, follow})` — e.g. a tab-return re-read still waiting on `queryPermission` while the user clicks Reconnect) — a false "superseded" for the same file. With the epoch they compare only `signal.aborted`; `follow` updates no longer look like a source change. The followed-file state (`handle`, `lastModified`) is per epoch.
- **`active`:** goes; `disposed` + an aborted epoch covers it (`dispose()` aborts). Actions early-return on `epoch.signal.aborted && disposed` → simply `disposed`.
- **`OpenFileResult`:** `status` discriminant. `refreshLocal` maps `superseded` → `{ kind: 'skipped' }` as today. `announceOpen` is a `switch` with `const _: never = res`.

## Risks / Trade-offs

- [Changing when generation-equivalent bumps happen alters a race] → the epoch switches at exactly today's `++generation` sites; the ported tests (overtaken open, switch-back during re-read, write order, boot vs open) must pass unchanged before adding new ones.
- [Linked signals leak listeners] → `anySignal` removes its listeners when either side aborts and when the open finishes (`finally`).
