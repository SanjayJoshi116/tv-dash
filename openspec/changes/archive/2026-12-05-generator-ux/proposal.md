## Why

The generator's search shows only text rows, uses the default light Tk look next to a dark dashboard, and needs the mouse for most steps. 19 of 23 changes for `docs/IDEAS.md` → Outside `src/`.

## What Changes

- The selected search result shows its poster thumbnail and overview.
- A dark ttk theme matching the dashboard's Default Dark colors (a light one follows the OS setting).
- Keyboard flow: Enter in search runs it, ↓/↑ move through results, Enter opens / saves, Space toggles the focused season.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `csv-generator`

## Impact

- Generator GUI only (core untouched); posters fetched from `image.tmdb.org` only (same allow-list as the app); `test:gen` cases; README screenshots.
- Docs: `docs/Claude_History.md`, `docs/IDEAS.md` (remove Outside `src/` P3 "Generator UX"), `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", version 0.4.185 (`package.json` → the CLAUDE.md lock-file command)
