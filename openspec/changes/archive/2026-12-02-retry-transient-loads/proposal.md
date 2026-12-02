## Why

A single dropped connection or a 502 from a restarting host shows the full-screen error even though the next request would succeed — the user has to press Retry for a failure the app could have absorbed. The fetch lifecycle already makes a fresh controller per attempt, so automatic retries are cheap to add. Second of nine sequential changes from `IDEAS.md` → Hooks; covers P2 "Retry with backoff for transient failures", P3 "`AbortSignal.timeout` + `AbortSignal.any`" (the per-attempt timeout is rebuilt here anyway) and their part of "Tests for the new behaviors". Builds on `harden-csv-fetch`.

## What Changes

- The full load of the site's CSV (first load without a saved copy, Retry) retries **network errors and HTTP 5xx** twice, after about 1s and 3s, while the page keeps showing its loading skeleton. A 404 (incl. a web page instead of the CSV), other 4xx, a parse error or a timeout fail at once — the user has already waited 10s for a timeout.
- No automatic retry while the browser reports it is offline (the existing "You're offline" screen retries on reconnect).
- Background refreshes are not retried (the next tab return / Refresh data covers them).
- The per-attempt timeout uses `AbortSignal.timeout` combined with the load's own controller via `AbortSignal.any` where the browser supports both, and the current `setTimeout` + flag elsewhere — one helper, same "didn't respond within 10 seconds" message.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `error-feedback`: new requirement — transient load failures are retried before the error is shown.

## Impact

- `src/hooks/useTvDataSource.ts` (`fetchData` attempt loop; stale checks between attempts), new `src/utils/retry.ts` (pure: `isTransient(err)`, `RETRY_DELAYS_MS`, `timeoutSignal(signal, ms)`).
- Tests: `retry.test.ts`, `useTvDataSource.test.ts` (fake timers: network error → success on 2nd attempt, 503 ×3 → error after 1s + 3s, 404 / parse / timeout → no retry, offline → no retry, Retry / unmount / opening a file during the backoff cancels it).
- Docs: `CLAUDE.md`, `IDEAS.md`, `CHANGELOG.md`, `features.txt`, version 0.4.80.
