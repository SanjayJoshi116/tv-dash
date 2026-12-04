## Context

Since 0.4.111 adding a season refreshes `REFRESHED_ON_UPDATE` for that row; the GUI has a parallel pool (`run_bg` / `post`) for TMDB calls.

## Decisions

- **Field list = every column `new_row` fills from TMDB** except the watched ones; defined once as `TMDB_FIELDS` and tested against `FIELDNAMES`.
- **Collect, then write once** (`update(..., move_to_end=False)` per row in memory, one `os.replace`), so a crash mid-refresh leaves the old file.
- **Diff-based summary:** compare old vs new per field; status changes and total-episode increases are counted separately.
- **GUI stays responsive:** progress `n / total` via `post`; cancel stops scheduling new fetches and writes nothing.

## Risks / Trade-offs

- [TMDB rate limits on large libraries] → the existing pool size and retry/backoff; the CLI prints progress.
