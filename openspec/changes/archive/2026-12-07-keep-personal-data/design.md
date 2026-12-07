## Context

`PersonalProvider` keeps marks in localStorage (`tvdash-personal`) and notes in IndexedDB (`tvdash-notes`, `NOTES_PENDING_KEY` for unload copies); none of these is cleared by `resetSettings()`, which removes `SETTINGS_KEY`, `SIDEBAR_KEY` and the CSV cache only. Every `PersonalEntry` carries `updatedAt` (combined entries take the newer of marks / note). `PersonalDataActions` (Data panel; reads the context itself, a documented exception) exports via `exportPersonal(entries, now)` + `downloadBlob`. The provider already owns a `message.useMessage()` holder. Nothing calls `navigator.storage`.

## Goals / Non-Goals

**Goals:** lower the chance of loss with what browsers offer, and make the backup state visible; no new dependency.

**Non-Goals:** auto-backup to a file (P3, deferred); sync between devices; counting deletions as changes (a cleared entry has no `updatedAt` left; "Delete my notes" is confirmed separately).

## Decisions

- **Backup record in its own raw key** `tvdash-personal-backup` (`{ lastExportAt?: number, remindedAt?: number, persistAsked?: true }`), parsed defensively, in `settings.ts` beside `PERSONAL_KEY` with read / write / remove / subscribe helpers. Not a `SETTINGS_SCHEMA` row: `resetSettings()` removes the whole settings key, and the record belongs with the personal data it describes (same reset exception as `tvdash-personal` / `tvdash-notes-pending`). Removed by `clearAll`.
- **Changed-since from `updatedAt`, not a counter:** `backupStatus(entries, record, now)` → `{ lastExportAt, changedSince, reminderDue }`; `changedSince` = entries with `updatedAt > lastExportAt` (all entries when never exported). No extra writes per edit, consistent across tabs, and imports count only entries newer than the export. Thresholds `BACKUP_REMIND_DAYS = 30`, `BACKUP_REMIND_CHANGES = 10` in `constants/`.
- **Persistence wrapper** `utils/storagePersistence.ts`: `isPersisted(): Promise<boolean | null>` (null = unsupported) and `requestPersist(): Promise<boolean | null>`, feature-detected, every rejection caught. The provider calls `requestPersist()` inside `update()` when `!record.persistAsked` (an edit is a user gesture, which Firefox needs to prompt) and sets `persistAsked`. The Data panel reads `isPersisted()` when it opens and offers "Ask the browser to keep it" while false.
- **Reminder:** the provider evaluates `reminderDue` once per visit after notes have loaded (`notesLoaded`, so note edits count) and when `remindedAt <= lastExportAt` (or unset); shows an antd `notification` (holder in the provider, `placement: 'bottomRight'`, no auto-close sound / icon fuss) with "Export now"; sets `remindedAt = now` when shown. Not a modal: quiet by design.
- **One export path:** `downloadPersonalExport(entries, now)` (builds the JSON, `downloadBlob`, `exportFileName('personal', now)`) then `writeBackupRecord({ …, lastExportAt: now })`, used by the Data panel and the notice. Relative wording ("40 days ago", "today") via a `formatRelativeDays` in `utils/format.ts` if none exists.

## Risks / Trade-offs

- [Firefox's prompt may surprise the user on a first favorite] → asked once, only on a deliberate edit; the panel explains the status afterwards.
- [Safari's 7-day clearing ignores `persist()` for non-installed sites] → the status reads "May be cleared", and the reminder covers it.
- [The record itself can be evicted with the data] → then there's nothing to back up either; on a fresh state "No backup yet" is accurate.
- [CLAUDE.md size budget] → the reset-exception line gains one key name; trim elsewhere if needed.
