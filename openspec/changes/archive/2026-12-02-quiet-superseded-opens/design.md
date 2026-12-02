## Context

`openFile` (`useTvDataSource`) has two "overtaken" exits: `!mountedRef.current` → `fail('the dashboard is closed')` and `superseded()` (generation moved or a newer `openSeqRef`) → `fail('another data source was chosen meanwhile')`. Both reach `announceOpen` as `ok: false` → `api.error(…)`. `refreshLocal` wraps `openFile` as `{ kind: 'opened', result }`, and `DataSourceButton.announceRefresh` forwards `result` to `announceOpen`. Remembered-file writes go through `queueLocal`; the existing test can't observe ordering because fake-indexeddb completes the put synchronously enough.

## Goals / Non-Goals

**Goals:** no toast for overtaken opens; a write-order test that fails without `queueLocal`.

**Non-Goals:** changing which open wins; new UI for "replaced by a newer file".

## Decisions

- **Result shape:** `OpenFileResult` adds `| { ok: false; superseded: true; name: string }` (no `reason`). A separate union member, not a magic reason string — callers can't miss it in a `switch` and `announceOpen` returns early on `'superseded' in res`. "Dashboard closed" uses it too: the toast would render into an unmounted holder anyway. Alternative — `refreshLocal` mapping to `{ kind: 'skipped' }` only: leaves the user-picked double-open case noisy; rejected (the `refreshLocal` mapping is still done, so `announceRefresh` needs no branch).
- **Deterministic write-order test:** `vi.mock('../utils/csvCache', async orig => ({ ...await orig(), writeLocalSource: vi.fn(...) }))` scoped to a dedicated test file (`useTvDataSource.localQueue.test.ts`) so the other tests keep the real module. The mock holds the put on a deferred promise; the test opens a file, calls `switchToSiteData()` (its delete queues behind), then releases the put and asserts `readLocalSource()` is `null`. Verified once by temporarily bypassing `queueLocal` (the test must fail) — noted in the task, not committed.

## Risks / Trade-offs

- [A caller that checks `res.reason` on `ok: false`] → TypeScript narrows; `announceOpen` and `announceRefresh` are the only consumers (grep in tasks).
