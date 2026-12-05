## Why

A local file opened in one tab doesn't reach another (it stays on the site CSV until a reload), and that tab's "Use the site's data" silently deletes the first tab's remembered file. Settings already sync across tabs; the data source is the one shared thing that doesn't. 6 of 13 changes for `docs/IDEAS.md` → `src/data/`.

## What Changes

- A `BroadcastChannel` (`tvdash-data`) announces source choices (file opened / back to the site's data) and newly saved site texts.
- Other tabs offer "Another tab switched to `file.csv` — switch here too?" (or "…to the site's data") instead of switching silently; accepting loads the remembered file from IndexedDB.
- A newly saved site text is adopted from IndexedDB by tabs on the site's data (no extra fetch), through the normal publish (diff / guard apply).
- Messages carry no CSV content, only kind / name / timestamps.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `local-csv-source`
- `data-cache`

## Impact

- `tvDataStore.ts` (post on choice / save; handle incoming), `src/utils/dataChannel.ts` (typed, untrusted messages validated), a prompt notice in `AppLayout`.
- Tests: store tests with the in-process fake channel (reuse / move the `PersonalProvider.idb.test.tsx` `FakeChannel` into a fixture), e2e with `newTab()`.
- Docs: README, `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P2 "Tabs agree on the source"), version 0.4.201 (`package.json` → the CLAUDE.md lock-file command).
