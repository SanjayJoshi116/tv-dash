## 1. Helpers

- [x] 1.1 `src/utils/retry.ts`: `RETRY_DELAYS_MS`, `isTransient(err, timedOut)`, `timeoutSignal(signal, ms)` (native `AbortSignal.any` / `.timeout` path + fallback)
- [x] 1.2 `retry.test.ts`: 5xx / `TypeError` transient; 404 / 4xx / parse / timeout not; `timeoutSignal` times out, follows the parent's abort, `clear()` stops the timer — native path and with the statics removed

## 2. Full load retries

- [x] 2.1 `fetchData`: attempt loop with the delays, stale check before each attempt, no retry when `navigator.onLine === false`; `refresh` switched to `timeoutSignal` (no retries)
- [x] 2.2 `useTvDataSource.test.ts` (fake timers): network error then success → ready, never `error`; 503 × 3 → three requests at 0 / ~1s / ~4s then http error; 404 / parse / timeout → one request; offline → one request; Retry / `openFile` / `switchToSiteData` / unmount during the wait → no further request and no state change

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` — done 2026-12-02: lint + build clean, 1268 unit, 321 e2e, 5 PWA, 9 sub-path
- [x] 3.2 `CLAUDE.md` (retry rule, `timeoutSignal`), `IDEAS.md` (remove P2 retry + P3 `AbortSignal` ideas, narrow "Tests for the new behaviors"), `CHANGELOG.md`, `features.txt`, version 0.4.80
