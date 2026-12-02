## Why

The data context exposes `{ data, loading, error, warnings, … }` and every consumer must check `loading` → `error` → `data` in that order — a CLAUDE.md convention, not something TypeScript enforces. Errors and warnings are preformatted strings, so the UI can't tell a missing file from a timeout from a broken CSV ("HTTP 404: " with an empty status text, "Request timed out. Check that tv_series.csv is in the public/ folder." for what is really a slow connection), and the warning banner can't say *what kind* of rows were skipped. This is the first of six sequential Context changes (`IDEAS.md` → Context): it fixes the value's shape so the later ones (selectors, auto-refresh, cache, local CSV, personal data) build on typed state. Ideas covered: P1 "Discriminated-union value", P2 "Structured errors", P3 "Structured warnings", P3 "Rename for clarity".

## What Changes

- The context value becomes a discriminated union on `status` (`'loading' | 'error' | 'ready'`); `data` exists only on `ready`, `error` only on `error`. Shared fields (`warnings`, `refetch`, `refresh`, `refreshing`, `loadedAt`) stay on every variant. **BREAKING** (internal): every consumer (`DataGate`, `AppLayout`, the four pages) switches to `status`.
- Load errors become structured — `{ kind: 'http' | 'timeout' | 'network' | 'parse', status?, message }` — and the error screen shows a cause-specific title and hint: a 404 says the CSV wasn't found and how to add it, a timeout says the server didn't answer within 10 seconds, a network failure says the server couldn't be reached, a parse error says the file couldn't be read plus the parser's reason. HTTP errors never end in a dangling colon. Copy details includes the cause.
- CSV warnings become structured — `{ record, name, tvId, reason, message }` with `reason` ∈ wrong field count / invalid TV ID / duplicate TV ID. The banner adds a summary by reason ("1 wrong field count · 2 duplicate TV IDs"). The warning text (listed, copied, hashed for dismissal) stays exactly as today, so saved dismissals keep working.
- `src/context/TvDataContext.tsx` is renamed `TvDataProvider.tsx` (it only holds the provider).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `error-feedback`: data-load errors name their cause (not found / timed out / unreachable / unreadable) with a matching hint.
- `csv-warnings`: the banner summarizes skipped rows by reason.

## Impact

- `src/hooks/useTvData.ts` (state shape, error classification), `src/context/useTvDataContext.ts` (types), `src/context/TvDataContext.tsx` → `TvDataProvider.tsx` (+ `App.tsx` import), `src/components/DataGate.tsx`, `src/components/AppLayout.tsx`, `src/components/CsvWarningBanner.tsx`, `src/utils/parseSeriesCsv.ts` (warning objects), new `src/utils/dataError.ts` (error → title / hint), `src/pages/*Page.tsx` (status checks), `src/utils/pageTitle.ts` (input type).
- Tests: `useTvData.test.ts`, `parseSeriesCsv.test.ts`, `DataGate.test.tsx`, `CsvWarningBanner.test.tsx`, new `dataError.test.ts`; e2e assertions on error / warning text.
- Also resolves `IDEAS.md` → Hooks P2 "Accurate timeout message" and "`HTTP 404: ` with empty statusText".
- Docs: `CLAUDE.md` (data flow, CSV parsing, DataGate), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, version 0.4.66.
