## Context

`useTvData` returns a memoized `{ data, loading, error: string | null, warnings: string[], refetch, refresh, refreshing, loadedAt }`; `TvDataContextValue = ReturnType<typeof useTvData>`. `DataGate` (`state` prop, `Pick<…, 'data' | 'loading' | 'error' | 'refetch'>`) is the one runtime gate; `AppLayout` reads `warnings` / `data` / `loading` / `error` (title, Refresh button); `ShowsPage` reads `tvData.error` for its page clamp. `fetchCsv` throws `HTTP ${status}: ${statusText}`; the catch maps a `timedOut` flag to a fixed sentence; parse errors are plain `Error`s thrown by `parseSeriesCsv` inside `apply`. Warnings are built as strings in `parseSeriesCsv` (`tv_series.csv: skipped record N (Name) — why`), logged by `useTvData`, hashed by `CsvWarningBanner` (`hashWarnings`) for the saved `dismissedWarnings`.

## Goals / Non-Goals

**Goals:** TypeScript forces the loading → error → data check; error UI keyed on a cause, not string matching; warning reasons machine-readable while every visible / copied / hashed string stays byte-identical.

**Non-Goals:** selector hooks, derived indexes, context split (next change, `add-tv-data-selectors`); detecting "got index.html instead of CSV" (Hooks idea); retry / backoff.

## Decisions

- **Union shape** (`src/context/useTvDataContext.ts`):
  ```ts
  type TvDataCommon = { warnings: CsvWarning[]; refetch; refresh; refreshing; loadedAt }
  type TvDataState = TvDataCommon & (
    | { status: 'loading' }
    | { status: 'error'; error: TvDataError }
    | { status: 'ready'; data: TvSeries[] })
  ```
  `warnings` stays common (always `[]` unless ready) so the shell reads it without narrowing. `useTvData` keeps its internal `useState`s and builds the variant in its `useMemo` — the stale / controller / refresh logic is untouched. `TvDataContextValue` = `TvDataState` (declared, no longer `ReturnType`, so the union is the contract).
  - Alternative: a reducer with one state object — rejected: rewrites the tested fetch lifecycle for no behavior gain.
- **`DataGate`** takes `TvDataState` (`Pick` of the union isn't useful); `switch (state.status)` — `children(state.data)` only in `ready`. Its offline / retry logic reads `state.status === 'error'`.
- **`AppLayout` / `pageTitleFor`**: `pageTitleFor` keeps `{ data, loading }`; `AppLayout` passes `data: state.status === 'ready' ? state.data : []`, `loading: state.status === 'loading'`. Refresh button `disabled={state.status !== 'ready'}`.
- **Structured errors** — `TvDataError = { kind: 'http'; status: number; message } | { kind: 'timeout' | 'network' | 'parse'; message }`. Classified by stage, not by message: `fetchCsv` throws a small `HttpError` (status + statusText); in the catch, `timedOut` → timeout, `HttpError` → http, an error from `apply` (parse stage — wrap `apply` in its own try) → parse, anything else → network. `message` is the raw text (for Copy details / console).
- **Error copy** — pure `describeDataError(e): { title, description }` (`src/utils/dataError.ts`) is the one table: 404 → "Data file not found" / "There is no tv_series.csv at <CSV_URL>. Add it to public/ or create it with series-search.py."; other http → "Server error" / "HTTP 500 Internal Server Error" (`statusText || STATUS_TEXT[status] || ''`, trimmed — no dangling colon; a tiny own-key table for the common codes); timeout → "The server didn't respond" / "No answer within 10 seconds (`FETCH_TIMEOUT_MS`). Check your connection and retry."; network → "Couldn't reach the server"; parse → "The data file couldn't be read" / parser message. `DataGate` renders it; Copy details = title + description + `Cause: <kind>[ <status>]`. Offline branch unchanged.
- **Structured warnings** — `CsvWarning = { record: number; name: string | null; tvId: number | null; reason: 'field-count' | 'invalid-id' | 'duplicate-id'; message: string }` where `message` is today's exact string (built by one `formatWarning`). `parseSeriesCsv` returns `CsvWarning[]`; the "no valid rows" error uses `warnings[0].message`. Banner: list / copy / `hashWarnings` map to `.message` — hash input unchanged → saved dismissals hold. Summary from `summarizeWarnings(ws)` (pure, fixed reason order `WARNING_REASONS`, `{ reason, count }[]`), labels in the banner (`1 wrong field count`, `2 duplicate TV IDs`, `1 invalid TV ID`).
  - `tvId` is set for duplicates (the parsed id), `null` otherwise; `name` = the row's Name cell or `null`.
- **Rename**: `git mv src/context/TvDataContext.tsx src/context/TvDataProvider.tsx`; update `App.tsx` import and comments. Fast Refresh split stays.

## Risks / Trade-offs

- [Union breaks every consumer at once] → small set (DataGate, AppLayout, 4 pages); `tsc -b` lists them all; App smoke test + e2e cover each route.
- [Warning hash drift would re-show dismissed banners] → a test hashes the old string list and the new `.message` list for the fixture CSV and asserts equality.
- [Classification by stage misfiles an abort from unmount] → stale requests already return before classification (`isStale()` first).
