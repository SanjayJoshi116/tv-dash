## 1. Storage

- [x] 1.1 `recent-local` list in `csvCache.ts` (count + size cap, `runTx`), fed after `rememberLocalFile` resolves `true`; `resetSettings()` clears it; tests

## 2. Store

- [x] 2.1 Deferred forget: `pendingForget`, `confirmForget` (toast close + `pagehide`), `undoSwitch`; `site-chosen` posted on confirm
- [x] 2.2 `openRecent(id)`; store tests (undo, confirm, reload with pending, recent reopen with / without handle)

## 3. UI

- [x] 3.1 Undo toast on "Use the site's data"; Recent list in the Data panel; DOM tests

## 4. Verify & docs

- [x] 4.1 e2e: switch + undo; reopen from Recent (`TEST_CSV`)
- [x] 4.2 (verified 2026-12-05 with 0.4.209 — see CHANGELOG) `npm run lint`, `npm run test`, targeted e2e
- [x] 4.3 README, `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P3 "Undo \"Use the site's data\" / recent files"), version 0.4.206 (`package.json` → the CLAUDE.md lock-file command)

## Notes from apply

- `resetSettings()` needed no change: the `recent` store lives in the `tvdash` database, which a reset deletes whole.
- The pending forget is a store flag (no meta field): the UI owns the offer (antd message, 6 s `TIMING.undoSwitch`, `onClose` → `confirmForget`). `chooseSource()` and an incoming `local-opened` clear it, so a forget never deletes another choice's record.
- Recent entries are keyed by `openedAt`; a file of the same name replaces its older entry (a re-open moves it to the top). The file in use isn't listed.
- The handle case of `openRecent` is tested with a mocked `readRecentFile` (`tvDataStore.recent.test.ts`): fake-indexeddb can't store a handle with methods.
- e2e: two existing flows wait for the Undo offer to close (up to 10 s) before checking the file is forgotten.
