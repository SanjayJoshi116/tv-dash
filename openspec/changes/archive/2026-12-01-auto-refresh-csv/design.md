## Context

After `add-tv-data-selectors`: `useTvDataSource` (fetch lifecycle) feeds two contexts; `refresh(): Promise<boolean>` fetches with `cache: 'no-store'`, dedupes concurrent calls, keeps data on failure, and `apply(text)` skips parsing when the text equals the last one (same `data` array → no page re-render, meta changes only). `RefreshDataButton` shows "Couldn't refresh the data" on `false`. `useOnlineStatus()` exists. In production the service worker answers `/tv_series.csv` NetworkFirst (8s, caches 200 only). `vite.config.ts` has the `tvdash-theme-boot` and PWA plugins.

## Goals / Non-Goals

**Goals:** pick up generator changes with no clicks; zero work when nothing changed; dev-only live reload with no production code.

**Non-Goals:** polling while the tab stays visible; push from a server (there is none); live reload in `vite preview` / production.

## Decisions

- **Trigger** — `useRefreshOnVisible({ refresh, ready, loadedAt, minAgeMs = 30_000 })` (`src/hooks/`), used once in `TvDataProvider`: one `visibilitychange` listener; on `visible`, if `ready && navigator.onLine && loadedAt != null && Date.now() - loadedAt >= minAgeMs` → `refresh()` (result ignored). Latest values in a ref (listener subscribes once). `refresh` already dedupes a running one.
  - Alternative: `window` `focus` — rejected: fires on every devtools / iframe focus change; visibility is the "came back" signal. (An installed PWA window gets `visibilitychange` too.)
- **Silent** — automatic callers just ignore `refresh()`'s result; the failure message lives in `RefreshDataButton`, so the hook needs no option. (The spinner still shows while it runs — honest, and the button is the only indicator.)
- **Validators** — `useTvDataSource` keeps `validatorsRef = { etag, lastModified }` from every successful 200 (full load or refresh). Refresh sends `If-None-Match` / `If-Modified-Since` explicitly (with `cache: 'no-store'` the browser adds none itself). `fetchCsv` returns `{ kind: 'not-modified' } | { kind: 'text', text, validators }`; 304 → `setLoadedAt(Date.now())`, resolve `true`, no parse. The full load / Retry stays unconditional (it must produce data). A 304 to a request without validators can't happen; treat any 304 without current data as a network error.
  - SW: Workbox's NetworkFirst passes the 304 through (only 200s are cached) — verify in `pwa.spec.ts`; if it doesn't, the request just costs a full download as today.
  - Vite dev and `vite preview` (sirv) send `ETag`; GitHub Pages sends both — checked in the e2e.
- **Dev live reload** — `tvdash-csv-watch` plugin (`apply: 'serve'`): `configureServer` adds the CSV path (`<publicDir>/<CSV_FILE>`) to `server.watcher`; on `change` → `server.ws.send({ type: 'custom', event: 'tvdash:csv' })`; `handleHotUpdate` returns `[]` for that file so Vite never does a full reload of its own. Client: in `TvDataProvider`, `if (import.meta.hot) import.meta.hot.on('tvdash:csv', () => refresh())` inside an effect (with `off` in cleanup) — `import.meta.hot` is `undefined` in builds, so the block is tree-shaken. Debounce 200ms (editors / Python write in steps; `os.replace` fires add + change).
- **Data age** — unchanged: `loadedAt` moves on 304 and on identical text, so "Loaded just now" is truthful.

## Risks / Trade-offs

- [Visibility refresh while the user is mid-filter on Shows] → refresh never touches URL / filter state; an unchanged CSV re-renders no page (meta context).
- [Removed rows under the user] → same as Refresh data today (Shows clamps the page, Show Detail shows not found) — accepted.
- [Atomic replace (`os.replace`) changes the inode; chokidar may miss it] → watch the path (not the inode) and listen to `add` as well as `change`.
