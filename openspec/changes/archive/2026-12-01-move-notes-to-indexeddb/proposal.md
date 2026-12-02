## Why

All personal data — including notes of up to 2,000 characters per show — sits in one localStorage key (`tvdash-personal`). localStorage is small (about 5 MB per site, shared with the settings), synchronous, and every edit rewrites and re-parses the whole value. With notes on a few hundred shows that's hundreds of KB parsed on every page load and written on every save; a full quota today fails **silently** and the note is lost on reload. The marks that cards and filters need at first paint (favorite / rating / dropped) are tiny; the notes are only needed on a show's page and for export. Third of five sequential changes from `IDEAS.md` → Context; covers P3 "Personal data in IndexedDB" — done as a split, so first paint stays synchronous.

## What Changes

- Notes move to their own IndexedDB database; favorite / own rating / dropped stay in `tvdash-personal` (localStorage), so cards, filters, sorting and the Dashboard still have them on the first render.
- Existing notes move over automatically on the first visit after the update, without loss; the old copy is removed only once the move succeeded.
- Notes still sync across open tabs (via a broadcast between tabs instead of the storage event), still save as you type, and still survive `?reset` / Reset saved settings.
- A note that can't be saved (storage full / blocked) shows "Couldn't save your note" instead of failing silently.
- Export / import / delete cover both stores exactly as before (same file format).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `personal-data`: a failed note save is reported; existing notes are migrated without loss.

## Impact

- New `src/utils/notesStore.ts` (IndexedDB `tvdash-notes`, store `notes`, key = TV ID), `src/context/PersonalProvider.tsx` (notes loaded async into state, saved to IndexedDB, `BroadcastChannel('tvdash-notes')`, migration), `src/utils/settings.ts` (comment: reset never touches `tvdash-notes`), `src/utils/personal.ts` (marks vs notes split helpers), `PersonalDataActions` (export / import / delete over both).
- Tests: `notesStore.test.ts` (fake-indexeddb), `PersonalProvider.test.tsx` (migration, broadcast, save failure), `settings.test.ts`; e2e `personal.spec.ts` (old-format data migrates; notes survive `?reset`).
- Docs: `CLAUDE.md` (storage section), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README privacy note, version 0.4.74.
