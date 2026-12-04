## Why

Atomic writes protect against crashes, not against a wrong save (a deleted row, a bad bulk refresh). 16 of 23 changes for `IDEAS.md` → Outside `src/`.

## What Changes

- Before each write the current CSV is copied to `public/backups/tv_series-<timestamp>.csv`; the newest N (default 10) are kept.
- "Undo last save" in the window (and `undo` on the CLI) restores the newest backup (itself backed up first, so undo can be undone).
- `public/backups/` is gitignored and excluded from the production build and PWA precache.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `csv-generator`

## Impact

- Generator core (`CsvStore` write path), GUI (button), CLI (`undo`), `.gitignore`, `vite.config.ts` (exclude `backups/` from `dist` copy / precache), tests.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P2 "Rolling CSV backups"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.181 (`package.json` → the CLAUDE.md lock-file command)
