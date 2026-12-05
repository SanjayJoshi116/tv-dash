## Why

Opening a CSV always starts inside the app (button / drop). The installed PWA could be the OS's "Open with" target for `.csv` files, and CSV text on the clipboard (e.g. copied from a spreadsheet) could load without saving a file first. Both are new entry points to the existing `openFile` path. 9 of 13 changes for `docs/IDEAS.md` → `src/data/`.

## What Changes

- The PWA manifest registers `file_handlers` for `.csv` (`text/csv`); `launchQueue` consumers pass the launched file + handle to `openFile` (followed at once).
- Pasting CSV text (Ctrl+V on the Data panel, or dropping text) opens it under the name "Pasted CSV": same parser, size limit and rules as a file; remembered like a file without a handle (not followed).
- A new boot source is not needed for paste (it's an open); OS launch plugs into the boot list (0.4.202) so a launch at start wins over the remembered file.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `local-csv-source`
- `offline-support`

## Impact

- `vite.config` PWA manifest (`file_handlers`, base-path aware via `BASE_PATH`), `src/data/launchSource.ts` (boot source + runtime consumer), `DataSourceButton` (paste handler via `useHotkeys`, text drop), `utils/dataSourceEvents.ts`.
- Tests: store/boot tests with a fake `launchQueue`, DOM test for paste, e2e paste case (`TEST_CSV`); `e2e:pwa` checks the manifest entry.
- Docs: README, `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P2 "Open from the OS and from the clipboard"), version 0.4.205 (`package.json` → the CLAUDE.md lock-file command).
