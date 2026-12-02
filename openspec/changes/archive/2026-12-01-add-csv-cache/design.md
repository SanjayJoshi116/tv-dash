## Context

After `auto-refresh-csv`: `useTvDataSource` has a full load (`fetchData`, sets `loading`, clears data on error) and `refresh()` (background, conditional via stored `ETag` / `Last-Modified`, keeps data on failure); `apply(text)` parses + publishes `data` / `warnings` / `loadedAt`. Two contexts (data: status / data / index / error / refetch; meta: warnings / loadedAt / refreshing / refresh). Persistence rules: everything through `settings.ts` (localStorage), `resetSettings()` removes the keys the dashboard owns; `consumeResetParam()` runs before `createRoot`. Production also has the service worker's NetworkFirst CSV cache (8s timeout) — that gives offline, not instant paint.

## Goals / Non-Goals

**Goals:** paint saved data on the first render after the cache read resolves (~ms); revalidate through the existing refresh path; never show cached data next to an error screen.

**Non-Goals:** caching parsed rows (re-parsing ~160 rows is < 5ms; text keeps one parser path and the export / warnings identical); multi-version history; syncing the cache across tabs (each tab writes after its own load — last writer wins, both are valid copies).

## Decisions

- **Storage** — IndexedDB (CSV can exceed localStorage's ~5 MB budget once local files arrive in `add-local-csv-source`; and it's async, so it never blocks boot). `src/utils/csvCache.ts`: one database `tvdash` (v1), store `csv`, key = `CSV_URL` (a sub-path build doesn't read a root build's copy), value `{ text, savedAt, etag, lastModified }`. API: `readCachedCsv(key): Promise<Entry | null>`, `writeCachedCsv(key, entry): Promise<void>`, `deleteCachedCsv(key)` (the whole-database delete is in `resetSettings`, `settings.ts`, which names the database and must stay import-free) — every call `try`/`catch` → `null` / no-op, with a 1s guard on `open` (blocked / private modes can hang). No dependency; tests use `fake-indexeddb` (devDependency) — Vitest node env.
  - Alternative: Cache Storage (`caches.open`) — rejected: not available over `http://` LAN dev, and the SW already owns a cache of that name space.
- **Boot sequence** in `useTvDataSource`'s mount effect: `readCachedCsv` first (status `loading`, skeleton as today). Hit → `apply(entry.text)` in a try (parse error → `deleteCachedCsv`, fall through to the full load), set validators from the entry, mark meta `fromCache`, then `refresh({ silent: true })` — so revalidation is the existing conditional refresh (304 → `loadedAt` only). Miss → today's full load. The cache read races nothing: the network request starts after it (≤ the 1s guard), which costs at most that guard on a miss.
  - `loadedAt` after a cache start = `entry.savedAt` (true age, so the tooltip / notice say "saved 3 days ago"); a successful revalidation sets it to now.
- **Writes** — after every successful 200 apply (full load or refresh), `writeCachedCsv(CSV_URL, { text, savedAt: now, etag, lastModified })`, fire-and-forget. `savedAt` = when the server last confirmed the text: an unchanged 200 or a 304 rewrites only `savedAt` (+ validators), so the next start shows the right age.
- **Failure after a cache start** — meta gains `fromCache` (data is the unconfirmed saved copy) and `revalidateFailed` (a refresh failed while `fromCache`), both cleared by any server confirmation (200 or 304). `refresh()` reports only a boolean, so the notice carries no error detail — it doesn't need one. `StaleDataNotice` (`src/components/`, rendered by `AppLayout` above `CsvWarningBanner`, hidden while `useOnlineStatus()` is false — `OfflineNotice` covers that): antd `Alert type="info"` "Showing saved data — it may be out of date (saved <relativeTime>)." + Retry = `refresh()` (not silent: a failure shows the button's message). Data status stays `ready` — pages never see an error with stale rows, which keeps the CLAUDE.md "no stale rows next to an error" rule for the full-screen error.
- **Reset** — `resetSettings()` also calls `indexedDB.deleteDatabase(CSV_DB_NAME)` (fire-and-forget; `indexedDB.deleteDatabase` is queued before any later open, so the reloaded app sees it gone). `consumeResetParam()` gets the same via `resetSettings`.
- **`refetch` (Retry on the error screen)** stays a full, unconditional network load; on success it writes the cache.

## Risks / Trade-offs

- [Saved data briefly shows rows that were since removed] → replaced within the revalidation; same as a refresh today.
- [Two tabs on different CSV versions write alternately] → each copy is a valid full CSV; the next start revalidates anyway.
- [IndexedDB blocked (Firefox private mode, storage pressure eviction)] → every call degrades to "no cache" — today's behavior.
- [The skeleton still flashes for the few ms of the IndexedDB read] → the read is typically < 20ms; acceptable — no synchronous storage for multi-MB text.
