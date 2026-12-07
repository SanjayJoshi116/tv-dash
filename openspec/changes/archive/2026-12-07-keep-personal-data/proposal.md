## Why

Favorites, own ratings, dropped marks and notes exist only in this browser profile. Nothing asks the browser to keep them (`navigator.storage.persist()` is never called), so storage pressure can evict them and Safari clears script-written storage after about a week without a visit. Nothing reminds the user to export a backup either: the export time goes into the file only. For one user in one browser, losing this data is the real risk.

## What Changes

- The app asks the browser to keep its storage the first time the user edits personal data (once; Chromium decides silently, Firefox may ask the user)
- The Data panel's notes section shows whether the browser keeps the data ("Kept by the browser" / "May be cleared — export a backup", with a button to ask again) and when the last backup was made ("Last backup 40 days ago · 23 shows changed since" / "No backup yet")
- When the last backup is older than 30 days (or there is none) and at least 10 shows changed since, a quiet notice offers "Export now", once per backup period
- "Export my notes" and the notice's "Export now" record the export time; the record survives a settings reset (like the personal data) and is removed by "Delete my notes…"
- Not in this change: auto-backup to a file (File System Access API), kept as an idea in case the reminder proves too easy to ignore

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `personal-data`: new requirements "Ask the browser to keep personal data", "Backup status in the Data panel", "Backup reminder"; "Personal data is not reset with settings" also keeps the backup record (MODIFIED)

## Impact

- `src/utils/settings.ts`: a raw `tvdash-personal-backup` key (read / write / remove / subscribe) beside `tvdash-personal`, not cleared by `resetSettings()`; CLAUDE.md's reset exception names it
- `src/utils/personal.ts`: pure `backupStatus(entries, record, now)` (changed-since count from `updatedAt`, reminder due) + `downloadPersonalExport`
- New `src/utils/storagePersistence.ts` (feature-detected `persist()` / `persisted()`; never throws)
- `src/context/PersonalProvider.tsx` (persist request on the first edit, reminder notice holder), `src/components/PersonalDataActions.tsx` (status lines, ask-again button, export records the time)
- Tests: unit (status math, persistence wrapper with stubs), provider / Data panel jsdom, e2e `personal.spec.ts` (fixed clock)
