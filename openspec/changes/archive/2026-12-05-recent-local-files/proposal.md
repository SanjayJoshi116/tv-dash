## Why

"Use the site's data" deletes the remembered file record at once: one misclick and the file (and its handle) must be found and opened again. 10 of 13 changes for `docs/IDEAS.md` → `src/data/`.

## What Changes

- Switching to the site's data shows an Undo toast; the remembered file is only deleted once the toast closes without Undo.
- The Data panel lists the last few local files ("Recent": name, size, opened; followable when a handle was kept) — one click opens one again from its stored copy or handle.
- Recent files are personal-ish data stored in IndexedDB `tvdash`; cleared by Settings → reset (not personal data).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `local-csv-source`

## Impact

- `utils/csvCache.ts` (recent list: up to 5 entries with Blob + optional handle; via `runTx`), `tvDataStore.ts` / `localSource.ts` (deferred delete, `openRecent(id)`), `DataSourceButton` (Recent list, undo toast), `resetSettings()` clears the list.
- Tests: csvCache tests, store tests (undo restores source + file; toast close deletes), DOM test, e2e.
- Docs: README, `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P3 "Undo \"Use the site's data\" / recent files"), version 0.4.206 (`package.json` → the CLAUDE.md lock-file command).
