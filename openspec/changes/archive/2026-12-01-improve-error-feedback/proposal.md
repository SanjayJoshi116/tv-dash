## Why

The error and warning surfaces leave users stuck or uninformed. After a deploy, an open tab that navigates to a page whose code chunk no longer exists shows "Something went wrong" with only Retry (a plain reload usually fixes it — the app could do that itself). A failed CSV load while offline reads as a generic error and doesn't recover when the connection returns. The CSV warning banner lists 3 skipped rows and says "see browser console" for the rest — non-developers never open it — and it comes back on every reload for the same known rows. The generic loading spinner flashes for loads that finish in under 200ms. `IDEAS.md` → Components P1 "Self-healing stale chunk", P1 "No spinner flash", P1 "`CsvWarningBanner` lists everything", P2 "Offline-aware `ErrorState`", P3 "Persist banner dismissal", and P2 "Component tests" (for the components touched here).

## What Changes

- A page whose code fails to load (stale chunk after a deploy) reloads the app once automatically (activating a waiting service worker first); if it fails again, the in-layout error shows with Retry and a new "Go to Dashboard" action. Real render errors also get "Go to Dashboard".
- Error messages for data loading: when the browser is offline they say "You're offline" and retry automatically when the connection returns; otherwise they offer "Copy details" next to Retry.
- The generic loading indicator appears only if loading takes longer than 200ms (page skeletons are unchanged).
- The CSV warning banner can expand to list every skipped row (scrollable), and has a "Copy" action for pasting the list into a bug report. Dismissing it is remembered: the same set of warnings stays hidden after reloads until the set changes. Resetting saved settings shows it again.

## Capabilities

### New Capabilities
- `csv-warnings`: how skipped-row warnings are listed, copied and dismissed.
- `error-feedback`: data-load error messages (offline handling, copy details) and the delayed generic loading indicator.

### Modified Capabilities
- `navigation-feedback`: "Page errors stay inside the layout and clear on navigation" — a page-code load failure first reloads once automatically; page errors offer "Go to Dashboard" besides Retry.

## Impact

- `src/components/RouteErrors.tsx` (`PageError`), `ErrorState.tsx`, `LoadingState.tsx`, `CsvWarningBanner.tsx`; new `src/utils/chunkReload.ts` (detect + one-time guard in `sessionStorage`), `src/utils/hash.ts` (stable string hash); `src/utils/settings.ts` (new saved field `dismissedWarnings`).
- First component unit tests: `CsvWarningBanner.test.tsx`, `ErrorState.test.tsx`, `PageError` test.
- Docs: `CLAUDE.md` (Routing / errors, Loading state, localStorage saved fields, Tests), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README troubleshooting, version 0.4.59.
