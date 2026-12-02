## Context

After `add-csv-cache`: `useTvDataSource` boots from the IndexedDB copy of the site CSV (`csvCache.ts`, db `tvdash`, store `csv`, key `CSV_URL`), then revalidates through the conditional `refresh()`; auto-refresh on visible + dev live reload call `refresh({ silent })`; meta has `source: 'network' | 'cache'`, `revalidateError`, `loadedAt`, `refreshing`. `apply(text)` parses (main thread, `parseSeriesCsv`) and publishes. `TvDataError` kinds + `describeDataError` drive the error screen (`DataGate`). CSV-derived text is rendered only as React text / `<img src>`; that rule is about content, not origin.

## Goals / Non-Goals

**Goals:** one parse / publish path for every source; a failed file never disturbs the current data; local data survives reloads; the worker is an optimization with an identical result.

**Non-Goals:** editing / writing back the file (File System Access API write); watching the local file for changes (needs a persistent handle + permission prompts — "Open again" instead); multiple saved files; syncing the source across tabs (each tab decides at boot).

## Decisions

- **Source model** — `DataSource = { kind: 'site' } | { kind: 'local'; name; size; openedAt } | { kind: 'demo' }` in meta, next to the `fromCache` / `revalidateFailed` flags from `add-csv-cache` (which only ever concern the site's CSV). The data context is unchanged — pages don't care where rows came from.
- **Persistence** — `csvCache.ts` gets a second store `source` (db version 2, `onupgradeneeded` creates it), key `'local'` → `{ name, size, openedAt, text }`. Boot: local entry present (and not `?data=demo`) → apply it (parse failure → delete the entry, fall back to the site path), no network request; else the site path from `add-csv-cache`. "Use the site's data" (`switchToSiteData()`) deletes the entry, then runs the site path (cache start if present). `resetSettings()` already deletes the whole database.
  - Alternative: File System Access API handle — rejected: Chromium-only, permission prompt on every visit; text copy works everywhere.
- **Open / drop** — `openFile(file): Promise<OpenFileResult>` (`{ ok: true; name; shows; remembered } | { ok: false; name; reason }`) on meta. Checks before reading: size ≤ `MAX_LOCAL_CSV_BYTES` (20 MB), name ends `.csv` or type `text/csv` / `application/vnd.ms-excel` (Windows' CSV MIME). `file.text()` (no `FileReader` callback juggling). Parse → on fatal error resolve `{ ok: false, reason: <parser message> }`; on success write the store entry, publish data + warnings + `loadedAt`, set source. Data status stays `ready` throughout — a file open never shows the skeleton or the error screen; `refreshing`-like meta `opening: boolean` drives the button spinner / "Loading <name>…".
  - Input: hidden `<input type="file" id="data-source-file" name="data-source-file" accept=".csv,text/csv">` in `DataSourceButton`; reset its value after each pick so the same file can be chosen again ("Open again" = the same input).
  - Drop: `FileDropOverlay` (rendered by `AppLayout`) listens on `window` `dragenter` / `dragover` / `dragleave` / `drop` with a depth counter; shows only when `dataTransfer.types` includes `Files`; `preventDefault` on dragover/drop so the browser doesn't navigate to the file. Multiple files → first `.csv`.
  - Messages: antd `message` hook — success "Loaded <name> · N shows", failure "Couldn't use <name>: <reason>".
- **Refresh while local / demo** — `refresh()` resolves `false` immediately and auto-refresh / dev reload check `source.kind === 'site'`; `RefreshDataButton` disabled with tooltip "Local data — use Open again in Data to update".
- **Worker** — `parseCsvAsync(text): Promise<ParseResult>`: `text.length < WORKER_MIN_CHARS` (1_000_000) or no `Worker` → `parseSeriesCsv` directly. Else a module worker `new Worker(new URL('../workers/parseCsv.worker.ts', import.meta.url), { type: 'module' })`, created per parse and terminated after (rare operation), posting `{ ok, rows, warnings } | { ok: false, message }`; worker load error → main-thread fallback. `apply` becomes async for all sources; the stale checks (controller identity) already guard late results. Vite bundles the worker; `parseSeriesCsv` stays pure and shared.
- **Demo** — `?data=demo` read once at boot (like `?theme=`), only when `import.meta.env.DEV`; `const { DEMO_CSV } = await import('../demo/demoCsv')` inside that branch so the module is never in a production chunk. `demoCsv.ts` builds rows with `csv()` / `row()` from `parseSeriesCsv.fixture.ts` (one show per progress state, unknown values, a skipped row for the banner) — the e2e `TEST_CSV` stays its own (tests must not change when the demo does). Demo is session-only: not written to any store; the param stays in the URL (in-app links don't carry it, so navigating keeps the source until reload — documented).
- **404 action** — for `kind: 'http', status: 404` only, `DataGate` adds an "Open a CSV file…" button that calls `requestOpenFile()` (`src/utils/dataSourceEvents.ts`, a module-level listener set like `quickSwitcherEvents.ts`); `DataSourceButton` subscribes and clicks its hidden input synchronously (still inside the click's user activation — browsers refuse a file picker without one). `DataGate` keeps not reading context, and the file input stays in one place.
  - Alternative: an `onOpenFile` prop threaded through every page — rejected: four pages × one prop for one error case.

## Risks / Trade-offs

- [A local file silently "hides" new site data] → the Data button shows a "Local" badge on every page while a local file is in use.
- [Big text in IndexedDB on low-storage devices] → write failure is ignored (the file still works for this visit; the message says it won't be remembered).
- [Worker + StrictMode double effects] → a parse result for a superseded request is dropped by the existing stale check; the worker is terminated in `finally`.
- [Formula-like cells / hostile text in a user file] → same parser (`unguardCell`) and render rules as the site CSV; nothing new reaches `href`.
