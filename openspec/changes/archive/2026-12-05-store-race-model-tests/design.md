## Context

`tvDataStore.ts` coordinates async steps through one epoch `AbortController`, a per-open controller, a local-write queue and the CSV resource. Its tests (`tvDataStore.test.ts`, 1484 lines) are fixed sequences. fast-check is already a dev dependency.

## Goals / Non-Goals

**Goals:** find interleaving bugs automatically; state the store's invariants in one place; deterministic replay (seed + path printed on failure).
**Non-Goals:** testing parsing or the CSV resource's retry logic (own tests); React rendering.

## Decisions

- **`fc.asyncModelRun` + `fc.scheduler()`**: every fake async boundary (`readBoot`, `readCachedCsv`, `writeCachedCsv`, `confirmCachedCsv`, `rememberLocalFile`, `deleteLocalSource`, fetch, `parseCsvAsync`, `queryPermission` / `requestPermission`, `getFile`) is `s.schedule(...)`-wrapped, so the scheduler picks resolution order. Alternative (fake timers + manual resolves) was rejected: only explores what the author writes.
- **Model = a tiny reference**: which source the user chose last (site / file name / demo), whether disposed, which opens are in flight. Commands update it synchronously; the real store is checked against it once the scheduler drains (`await s.waitAll()` then `store.whenIdle()`).
- **Invariants after every step** (in one `checkInvariants(store, model)` helper):
  1. `status` is exactly one of loading / error / ready, and `data` is only exposed when ready.
  2. Data and `source` agree on origin (rows come from the file the source names; site rows only with `source.kind === 'site'`) — fakes tag rows with their origin via the TV ID range.
  3. A superseded source never publishes (once the model's last choice is X, no later snapshot shows another origin).
  4. `opening` is false once no open is in flight.
  5. `whenIdle()` settles (bounded by the scheduler; a hang fails the run).
  6. After `dispose()`, no listener call and no snapshot change.
- **Size**: `numRuns` ~200 locally, a smaller fixed count in CI to keep wall time (see the unit-time follow-up in IDEAS); `endOnFailure: true`.
- **Fakes** go in `src/data/tvDataStore.fixture.ts` (per CLAUDE.md shared fakes rule) — reuse what `tvDataStore.test.ts` already declares by moving it there, never re-declare.

## Risks / Trade-offs

- [Flaky / slow property runs] → deterministic seed on CI failure output; cap commands per run (~12).
- [Fakes drift from real modules] → typed against the real module signatures (`vi.mock` with `typeof import(...)`).
- [Finds real races] → that's the point: each one fixed with a plain regression case so the fix doesn't depend on the property test.

## Notes from apply (0.4.196)

- Commands are plain data (`{ cmd, steps }`) run by a small loop (fire, then release up to `steps` tasks with `s.waitOne()`), not `fc.asyncModelRun` / `fc.scheduledModelRun`: same shrinking, simpler to read, and the model needs to read the real store's state at call time (an effective switch needs a non-site source).
- Two races found while writing the model (by analysis; the test run is still pending): a re-read's open aborted the user's open in flight (fixed: `openFileAs(…, background)` returns overtaken instead), and opening a file / switching to the site published data and source in two changes (fixed: `publish(…, extra)` / one `set()`). Each has a plain regression case in `tvDataStore.test.ts`.
- First test run (targeted): the model failed three ways. (1) Boot published a remembered file's rows, awaited `queryPermission`, then set the source — two changes with a gap where the source read "site" (refresh / switch acted on the site). Fixed: `apply(…, extra)` takes the fields to publish with the rows (a promise, asked while the file parses); `handle` / `lastModified` are set before that publish (setting the source starts `syncObserver`) and only while the boot epoch is live. (2) A refresh started during boot (source still SITE) landed after boot's local publish and published site rows under the file's name (or held them for the shrink guard). Fixed: `onLoaded` drops a site load when the source isn't the site (and `resource.forget()`s its text) — boot's local publish isn't a `chooseSource()`, so nothing cancelled the resource. Regression case: "a site load that finishes under another source" in `tvDataStore.test.ts`; the handle-permission gap has no hand-written case (fake-indexeddb can't store a handle with functions) and is covered by the model only. (3) A model bug: a failed open counted as superseding earlier files; now only an open that resolved `'opened'` supersedes (a switch still does at once).
- `whenIdle()` settling is checked with a bounded loop (`s.waitIdle()` + a macrotask, 50 rounds) because the CSV resource may start timers.
