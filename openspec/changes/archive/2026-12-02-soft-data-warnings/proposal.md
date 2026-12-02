## Why

The parser warns only when it skips a row. Rows that are kept but contradict themselves pass silently: `episodesWatched > totalEpisodes` (Show Detail renders "110%"), a watched season above `seasons`, negative counts / popularity, an unparseable `First Air Date`. Second of 16 changes for `IDEAS.md` → Utils; covers P1 "Soft data-quality warnings".

## What Changes

- `CsvWarning` gains `level: 'skipped' | 'notice'`; `WarningReason` gains notice reasons `episodes-over-total`, `season-over-count`, `negative-value`, `bad-date`. The row is kept; nothing is changed in it.
- Notice messages read `tv_series.csv: record N (Name) — <why>` (no "skipped"). Skip messages keep their text byte for byte, and skip warnings stay first, so a CSV with no notices keeps the same warning hash (dismissals survive).
- The banner title counts both kinds: "2 rows in tv_series.csv skipped · 3 rows look inconsistent" (only the parts that occur; the skipped-only title is unchanged); the reason summary lists notice reasons after skip reasons.
- A notice-only banner uses the `info` type, not `warning`.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `csv-warnings`: banner title and summary cover rows that were kept but look inconsistent.

## Impact

- `src/utils/parseSeriesCsv.ts` (+ test), `src/components/CsvWarningBanner.tsx` (+ test); `useTvDataContext.ts` / `tvDataStore.ts` only pass warnings through.
- A dismissed banner reappears once for a CSV that now has notices (new set) — intended.
- Docs: `Claude_History.md` (CSV parsing), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.105.
