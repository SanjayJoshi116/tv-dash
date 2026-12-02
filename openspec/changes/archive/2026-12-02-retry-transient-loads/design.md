## Context

`fetchData` (full load / Retry) makes one `AbortController`, stores it in `controllerRef` (stale = superseded), arms `setTimeout(FETCH_TIMEOUT_MS)` that sets `timedOut` and aborts, then classifies the failure. `refresh` has its own controller and timeout. Build target is Vite 5's default (`modules`: Chrome 87, Safari 14) — older than `AbortSignal.any` (Chrome 116, Safari 17.4) and `AbortSignal.timeout` (Chrome 103, Safari 16).

## Goals / Non-Goals

**Goals:** absorb one-off network / 5xx failures on the full load; one timeout helper for both loads.

**Non-Goals:** retrying refreshes, local files or the saved-copy start; a user-visible "retrying…" indicator (the skeleton stays; the wait is ≤ ~4s plus attempts).

## Decisions

- **Attempt loop inside `fetchData`, one controller per load, not per attempt.** `controllerRef` keeps meaning "this load"; the backoff wait is a `setTimeout` whose callback first checks `isStale()` (Retry, `openFile`, `switchToSiteData` and unmount all replace / null the controller, so a pending retry dies on its own — plus the timer is cleared via the controller's `abort` event). Each attempt gets a fresh timeout signal combined with the load's signal.
- **What is transient** — pure `isTransient(err, timedOut)`: `HttpError` with status ≥ 500, or a non-`HttpError` / non-`ParseStageError` failure that isn't the timeout (a fetch `TypeError`). Timeout excluded: 3 × 10s would keep the skeleton up for 30s+.
- **Delays** `RETRY_DELAYS_MS = [1000, 3000]` (fixed, no jitter — one client per user, nothing to de-synchronize).
- **Offline** — `navigator.onLine === false` before scheduling a retry → fail now; `DataGate` already refetches on the online transition.
- **`timeoutSignal(signal, ms)` → `{ signal, timedOut(): boolean, clear() }`.** With `AbortSignal.any` + `AbortSignal.timeout` available: `any([signal, timeout])`, `timedOut` = `timeout.aborted`. Otherwise a child controller aborted by `setTimeout` or by the parent's `abort` event, `timedOut` = flag. Same contract either way, so the classification code doesn't branch; `refresh` uses it too. The feature check is per call (cheap) so tests can delete the statics to cover the fallback.

## Risks / Trade-offs

- [A genuinely broken server now takes ~4s longer to show its error] → acceptable; 404 / parse errors (the common "misconfigured" cases) are still immediate.
- [Retry with fake timers interacting with `parseCsvAsync`'s microtasks] → tests advance timers with `vi.advanceTimersByTimeAsync`.
