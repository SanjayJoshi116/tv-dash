## Why

Row order is the watch history, but updating an existing show rewrites its row in place, so adding season 4 of a show first saved a year ago never reaches Dashboard "Recently Watched" or the Shows recent-first order (open BUG_BACKLOG item). 12 of 23 changes for `IDEAS.md` → Outside `src/`.

## What Changes

- Updating an existing row moves it to the end of the CSV by default.
- A "Keep position" checkbox in the window (and `--keep-position` on CLI `add`) keeps the row where it is, for metadata-only fixes.
- Fixes the BUG_BACKLOG item.

## Capabilities

### New Capabilities
- `csv-generator`: see `specs/csv-generator/spec.md`

### Modified Capabilities
<!-- none -->

## Impact

- Generator core (`CsvStore.update`), GUI (checkbox), CLI (`add --keep-position`), tests, BUG_BACKLOG.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P1 "Re-watch moves the row to the end"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.177 (`package.json` → the CLAUDE.md lock-file command)
