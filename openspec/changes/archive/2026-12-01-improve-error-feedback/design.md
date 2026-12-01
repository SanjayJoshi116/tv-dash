## Context

`PageError` (`RouteErrors.tsx`) is the pathless pages route's `errorElement`: `ErrorState` with Retry = `window.location.reload()`. `DataGate` shows `ErrorState` with `state.refetch` for CSV failures. `ErrorState` is an antd `Alert` with one Retry button. `LoadingState` is `Spin` (only `DataGate`'s default fallback now — every page passes a skeleton). `CsvWarningBanner` gets `warnings` from `AppLayout` and hides for the dismissed array identity. `activateWaitingServiceWorker()` (`utils/serviceWorker.ts`) already exists for the crash screen. `useOnlineStatus()` exists. Settings go through `settings.ts`; reset removes `tvdash-settings`.

## Goals / Non-Goals

**Goals:** self-heal stale chunks without loops; consistent error actions; full warning list; remembered dismissal.

**Non-Goals:** auto-reload for render errors (would loop on a deterministic bug); clearing the service worker cache; syncing banner dismissal across tabs (per-load decision, like `showsView`).

## Decisions

- **Chunk detection** (`utils/chunkReload.ts`, pure + tiny storage wrapper): `isChunkLoadError(e)` — `errorMessage(e)` matches `/Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Loading chunk \d+ failed/i`. `shouldAutoReload(now)` reads `sessionStorage['tvdash-chunk-reload']` (timestamp); true when absent or older than 30s, and writes `now` before returning true. All storage access in `try` (blocked storage → no auto-reload, show the error). `sessionStorage` is per tab and not part of saved settings, so `resetSettings` doesn't need it; CLAUDE.md documents it as the one `sessionStorage` key.
- **`PageError`**: on mount, `useEffect` — if `isChunkLoadError(error) && shouldAutoReload(Date.now())` → `await activateWaitingServiceWorker(); location.reload()` and render a neutral "Updating…" `LoadingState` meanwhile; else `ErrorState` with Retry + "Go to Dashboard" (`navigate('/')`, router-relative so the base path holds). Reload function injectable via a prop for tests (like `RootErrorBoundary`'s `reload`).
- **`ErrorState`** gets optional `actions` (extra buttons) and `copyText`; offline handling lives in `DataGate` (it knows it's a data error): `const online = useOnlineStatus()`; offline → `message="You're offline"`, description "The data will load when you're back online", and an effect calling `refetch` on the offline → online transition (ref of the previous value — no set-state). Online → "Copy details" (`navigator.clipboard.writeText`, antd `App.useApp().message` or the static `message` — use the hook form like `UpdatePrompt`'s notification for theming).
- **`LoadingState`**: `Spin delay={200}`.
- **Banner**: `expanded` state; collapsed = first 3 + `Button type="link"` "Show all N"; expanded = all in a `div` with `maxHeight: 200, overflowY: 'auto'`, `role="list"` items. Copy = `Button size="small"` "Copy" in the Alert `action`. Dismissal: `hashWarnings(warnings)` = FNV-1a 32-bit hex of `warnings.join('\n')` (`utils/hash.ts`); `onClose` → `saveSetting('dismissedWarnings', hash)`; hidden when `getSettings().dismissedWarnings === hash(warnings)` (read via `parseDismissedWarnings` — string or `null`), plus the existing in-memory identity check so dismissal applies before re-render. Changes CLAUDE.md's documented "refetch re-shows it" to "a different set re-shows it".
  - Alternative: store the full warning list — rejected: can be large; a hash is enough to compare.

## Risks / Trade-offs

- [False-positive chunk detection on a network blip] → one reload, then the guard shows the error — acceptable.
- [Clipboard API needs a secure context] → `localhost` / https are secure; failure path shows "Copy failed".
- [Hash collision hides a new warning set] → 32-bit FNV over a short list; negligible.
