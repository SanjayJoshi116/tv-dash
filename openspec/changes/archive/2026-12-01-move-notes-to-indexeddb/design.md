## Context

`PersonalProvider` holds `PersonalData` (`favorite` / `myRating` / `dropped` / `notes` / `updatedAt` per TV ID) read synchronously from localStorage `tvdash-personal` (`readPersonalRaw`), saves per show with read-merge-write, debounces notes 500ms (flush on unmount + `pagehide`), and syncs other tabs through the `storage` event (`subscribePersonal`) with a pending-note guard. `resetSettings()` deletes the IndexedDB database `tvdash` (saved CSV copy + local source) — personal data must survive a reset, so notes can't live there. `csvCache.ts` shows the IndexedDB wrapper pattern (open guard, never throws, open + close per call); tests use `fake-indexeddb`.

## Goals / Non-Goals

**Goals:** first paint never waits on IndexedDB (marks stay sync); notes off the localStorage quota; a loud failure instead of a silent one; a migration that can't lose data.

**Non-Goals:** moving the marks too (they're a few KB and needed synchronously); IndexedDB for settings; changing the export file format.

## Decisions

- **Split** — `tvdash-personal` keeps `{ favorite?, myRating?, dropped?, updatedAt }` per show (notes no longer written there). Notes live in IndexedDB database **`tvdash-notes`** (its own database, which `resetSettings` never deletes — a comment in `settings.ts` next to `CSV_DB_NAME` says why), store `notes`, key = TV ID string, value `{ text, updatedAt }`. `utils/notesStore.ts`: `readAllNotes(): Promise<Record<string, Note> | null>` (null = unavailable), `writeNote(tvId, note | null): Promise<boolean>`, `clearNotes()`, same never-throw / 1s open guard as `csvCache.ts`.
- **Provider state** — `entries` stays one merged `PersonalData` for consumers (no API change): marks from localStorage at once; notes merged in when `readAllNotes()` resolves (one state update; Show Detail's notes field shows a brief "Loading notes…" placeholder until then, `#personal-notes` disabled). `update(tvId, { notes })` debounces as before, then `writeNote`; a `false` result → antd message "Couldn't save your note" (once per show until a later save succeeds) and the text stays in state. Marks saving is unchanged.
- **Cross-tab** — `BroadcastChannel('tvdash-notes')`: after a successful `writeNote`, post `{ tvId, note }`; receivers apply it unless that show's note is pending locally (the existing guard). Mark changes keep using the `storage` event. Browsers without `BroadcastChannel` → no live note sync (notes reload on the next visit) — acceptable, all evergreen browsers have it.
- **Migration** (in the provider's load effect, idempotent): read `tvdash-personal`; for every entry with `notes`, if IndexedDB has no note for that id or an older `updatedAt`, `writeNote` it; only when **every** write succeeded, rewrite `tvdash-personal` without the `notes` fields (read-merge-write, so a concurrent tab's mark edit survives). Any failure → keep the localStorage notes, show them from there (merge rule: newer `updatedAt` wins), retry next visit. Two tabs migrating at once write the same notes (same `updatedAt`) — harmless.
- **Export / import / delete** — export merges both stores into the same JSON; import splits each entry (marks → localStorage, notes → IndexedDB); delete clears both (`removePersonal` + `clearNotes`). `PersonalDataActions` unchanged apart from awaiting the provider's now-async `importData` / `clearAll`.

## Risks / Trade-offs

- [Notes flash in a moment after Show Detail renders] → placeholder + disabled field for that moment (< 20ms typically); marks are unaffected.
- [`pagehide` flush is now async (IndexedDB)] → the write is queued before unload; browsers usually complete short IndexedDB transactions on unload, and the localStorage fallback below covers the rest: on `pagehide`, pending notes are *also* written to a small `tvdash-notes-pending` localStorage key, folded into IndexedDB on the next load (then removed).
- [Two storage systems to keep consistent] → one merge rule everywhere (newer `updatedAt` wins), pinned by tests.
