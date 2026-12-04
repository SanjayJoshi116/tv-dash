## Why

Search results don't show whether a show is already in the CSV, so you open a show just to find it's saved. 14 of 23 changes for `IDEAS.md` → Outside `src/`.

## What Changes

- A "Saved" column in the search results: empty for new shows, `✓ S1–S3` (seasons watched, compressed ranges) for saved ones.
- Updates after a save without a new search.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `csv-generator`

## Impact

- GUI results `Treeview`, core helper for the season-range label, tests.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P1 "Mark already-saved shows in the search table"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.179 (`package.json` → the CLAUDE.md lock-file command)
