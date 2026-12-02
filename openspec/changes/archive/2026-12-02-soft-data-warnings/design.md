## Context

`createAccumulator()` in `parseSeriesCsv.ts` collects `fieldWarnings` then `rowWarnings` (order is part of the dismissal hash). `summarizeWarnings` counts per reason in `WARNING_REASONS` order; `CsvWarningBanner` maps reasons to labels (`REASON_LABELS`) and titles "N rows in tv_series.csv skipped".

## Goals / Non-Goals

**Goals:** flag kept-but-inconsistent rows; keep every existing message and the order of existing warnings.

**Non-Goals:** fixing values (no clamping — Show Detail's percentage stays as computed; that is a separate UI choice); checks across rows.

## Decisions

- **Checks run in `row()` after the row is accepted** (`checkRow(series): { reason, why }[]`, pure, exported for tests): `episodesWatched > totalEpisodes` when `totalEpisodes > 0`; any `seasonsWatched` entry > `seasons` when `seasons != null`; any of `totalEpisodes`, `episodesWatched`, `totalRuntimeWatched`, `popularity`, `voteCount` < 0 (one notice naming the first field); `firstAirDate` non-empty and not a valid `YYYY-MM-DD` (UTC parse, round-trips). At most one notice per reason per row.
- **Third list `noticeWarnings`**, appended after `fieldWarnings` + `rowWarnings` → the existing prefix (and hash for notice-free CSVs) is unchanged.
- **`level`** on every warning (`'skipped'` for the existing three reasons). `WARNING_REASONS` gets the notice reasons appended (summary order: skips, then notices). `summarizeWarnings` unchanged in shape.
- **"All rows skipped" check** counts only `level === 'skipped'` — notices never make a file fatal; the fatal message still quotes the first *skipped* warning.
- **Banner:** `bannerTitle` from counts per level (`N rows in tv_series.csv skipped` — unchanged — then `M rows look inconsistent`, joined with ` · `; notice-only: `M rows in tv_series.csv look inconsistent`); `type` = `warning` when any skipped, else `info`. `REASON_LABELS` gains the four labels (`episodes watched over total`, `watched season(s) beyond the season count`, `negative value(s)`, `unreadable first air date(s)`).

## Risks / Trade-offs

- [A real library with many tiny inconsistencies → a noisy banner] → dismissal works as before; the list is capped / scrollable already.
- [`message` wording becomes part of the hash] → recorded in the parser comment; never reword these either.
