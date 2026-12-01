## 1. Pure helpers

- [x] 1.1 `utils/chunkReload.ts`: `isChunkLoadError(e)`, `shouldAutoReload(now)` (sessionStorage guard, 30s, storage errors → false) + tests (Chrome / Firefox / Safari messages, non-chunk errors, guard window, blocked storage)
- [x] 1.2 `utils/hash.ts`: `hashWarnings(list)` (FNV-1a hex) + tests (stable, order-sensitive, empty)
- [x] 1.3 `settings.ts`: `parseDismissedWarnings(raw)` (string | null) + test

## 2. Page errors

- [x] 2.1 `PageError`: auto-reload once for chunk errors (`activateWaitingServiceWorker` first, injectable reload), else `ErrorState` with Retry + Go to Dashboard
- [x] 2.2 `PageError.test.tsx` (jsdom, memory router): chunk error → reload called once; second time within 30s → error UI; render error → no reload, both buttons; Go to Dashboard navigates to `/`

## 3. Data errors + loading

- [x] 3.1 `ErrorState`: optional `actions`, `copyText` → Copy details (clipboard + confirmation / failure)
- [x] 3.2 `DataGate`: offline message + refetch on offline → online; Copy details when online; extend `DataGate.test.tsx` (offline text, auto-refetch on `online`, copy)
- [x] 3.3 `LoadingState`: `Spin delay={200}`; test that nothing is visible before 200ms (fake timers)

## 4. Warning banner

- [x] 4.1 `CsvWarningBanner`: Show all N (scroll box), Copy, persisted dismissal by hash
- [x] 4.2 `CsvWarningBanner.test.tsx` (jsdom): 3 shown + Show all, expanded lists all, Copy writes all lines, dismiss → saved hash → remount with same warnings hidden, different warnings shown, `resetSettings` → shown

## 5. e2e

- [x] 5.1 `navigation.spec.ts`: page module request aborted once → app reloads and the page renders; aborted always → in-layout error with Retry + Go to Dashboard (no reload loop — count navigations)
- [x] 5.2 `dashboard.spec.ts` banner: Show all lists every skipped `TEST_CSV` row; dismiss + reload → hidden; Copy (grant clipboard permissions) → clipboard text
- [x] 5.3 offline data error: CSV route aborted + `context.setOffline(true)` → "You're offline"; go online + unblock → data renders without clicking Retry

## 6. Verify & docs

- [x] 6.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`, `npm run e2e:pwa`
- [x] 6.2 `CLAUDE.md` (Routing / errors, Loading state, localStorage saved fields + the one sessionStorage key, Tests), `IDEAS.md` (five ideas → Completed; Component tests partly), `CHANGELOG.md`, `features.txt`, README, version 0.4.59
