## Why

Starting a library from scratch is slow when the history already exists in Trakt, TV Time or Netflix. 20 of 23 changes for `docs/IDEAS.md` → Outside `src/`.

## What Changes

- A one-off importer (`import <file> --from trakt|tvtime|netflix` on the CLI, plus a window dialog) reads the export, groups episodes by show, matches titles via TMDB search and appends rows in watch order (oldest first).
- Ambiguous or unmatched titles go to a review step (pick a candidate, skip); nothing is written until the review is confirmed.
- Shows already in the CSV get their watched seasons merged (row moves to the end per `rewatch-moves-row`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `csv-generator`

## Impact

- Generator core (parsers per format, matcher), CLI `import`, GUI review dialog, tests with sample export files (synthetic).
- Docs: `docs/Claude_History.md`, `docs/IDEAS.md` (remove Outside `src/` P3 "Import from other trackers"), `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", version 0.4.186 (`package.json` → the CLAUDE.md lock-file command)
