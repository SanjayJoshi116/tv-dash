## 1. Notes store

- [x] 1.1 `src/utils/notesStore.ts` (`tvdash-notes` database, `readAllNotes` / `writeNote` / `clearNotes`, open guard, never throws) + `notesStore.test.ts` (round trip, delete, unavailable / throwing IndexedDB, malformed values)
- [x] 1.2 `settings.ts`: `NOTES_DB_NAME` + `NOTES_PENDING_KEY`, comment that `resetSettings` never touches them; `settings.test.ts` asserts reset leaves both

## 2. Provider

- [x] 2.1 Marks from localStorage at once, notes merged in after `readAllNotes()`; notes saves go to IndexedDB (debounce unchanged), `false` → "Couldn't save your note" message, text kept
- [x] 2.2 `pagehide`: pending notes also to `tvdash-notes-pending`; next load folds them into IndexedDB (newer wins) and removes the key
- [x] 2.3 `BroadcastChannel('tvdash-notes')` sync with the pending-note guard; mark sync via `storage` unchanged
- [x] 2.4 Migration: localStorage notes → IndexedDB (newer wins), strip `notes` from `tvdash-personal` only after every write succeeded (read-merge-write); failure → notes kept and shown, retried next visit
- [x] 2.5 Export / import / delete over both stores (`importData` / `clearAll` async); `PersonalDataActions` awaits them
- [x] 2.6 `PersonalCard`: "Loading notes…" placeholder, field disabled until notes are loaded
- [x] 2.7 Provider tests (fake-indexeddb + fake `BroadcastChannel`): migration success / partial failure / two runs, save failure message, broadcast apply + pending guard, pending-key fold-in, export / import round trip across both stores

## 3. Tests

- [x] 3.1 e2e `personal.spec.ts`: seed the old format (notes in `tvdash-personal`) → notes shown, localStorage value no longer has notes; notes survive `?reset`; another tab sees a note change (marks being synchronous is pinned by the existing card-heart tests, which never wait for notes)

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`, `npm run e2e:pwa` — done 2026-12-01 in the 0.4.77 verification pass (lint + build clean, 1106 unit, 314 e2e, 5 PWA, 9 sub-path)
- [x] 4.2 `CLAUDE.md` (storage: the split, `tvdash-notes`, pending key, reset exception), `IDEAS.md` (remove the idea), `CHANGELOG.md`, `features.txt`, README privacy note, version 0.4.74
