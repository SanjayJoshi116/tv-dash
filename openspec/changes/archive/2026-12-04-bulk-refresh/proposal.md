## Why

TMDB status, total episodes, rating and last air date go stale (a Returning Series ends, new episodes air), so "New eps" and completion drift; today only adding a season refreshes one row. 13 of 23 changes for `IDEAS.md` → Outside `src/`.

## What Changes

- "Refresh all" in the window and `refresh` on the CLI re-fetch details for every row through the existing worker / parallel pool.
- Only TMDB-sourced fields are updated; watched fields (`Seasons Watched`, `Episodes Watched`, total runtime watched) and row order are never changed.
- A summary of what changed ("12 updated: 3 now Ended, 5 have new episodes"); rows whose fetch failed are listed and left unchanged.
- One atomic write at the end.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `csv-generator`

## Impact

- Generator core (refresh routine, field list), GUI (button, progress, summary dialog), CLI (`refresh`), tests.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P1 "Bulk metadata refresh"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.178 (`package.json` → the CLAUDE.md lock-file command)
