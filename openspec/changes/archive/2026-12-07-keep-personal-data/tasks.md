## 1. Storage & logic

- [x] 1.1 `settings.ts`: `PERSONAL_BACKUP_KEY = 'tvdash-personal-backup'` + read / write / remove / subscribe (raw JSON, like `PERSONAL_KEY`); not in `resetSettings()`; parser `parseBackupRecord` in `utils/personal.ts`
- [x] 1.2 `backupStatus(entries, record, now)` + thresholds in `constants/`; `formatRelativeDays` in `utils/format.ts` (if missing); tests (never exported, changed-since by `updatedAt`, reminder due / not due / already reminded this period)
- [x] 1.3 `utils/storagePersistence.ts`: `isPersisted` / `requestPersist` (feature-detected, never throws) + tests with stubbed `navigator.storage`
- [x] 1.4 `downloadPersonalExport(entries, now)` used by every export, recording `lastExportAt`

## 2. Provider & panel

- [x] 2.1 `PersonalProvider.tsx`: `requestPersist()` on the first edit when not yet asked (sets `persistAsked`); `clearAll` removes the backup record
- [x] 2.2 Reminder: once per visit after `notesLoaded`, antd `notification` holder with "Export now"; sets `remindedAt`
- [x] 2.3 `PersonalDataActions.tsx`: persistence line + "Ask the browser to keep it" button (`id`), backup line ("Last backup … · N shows changed since" / "No backup yet"), live via the backup-key subscription

## 3. Tests

- [x] 3.1 Provider jsdom: first edit asks once; reminder shown once; `clearAll` removes the record; `?reset` (`resetSettings`) keeps it
- [x] 3.2 Data panel jsdom: status lines for kept / not kept / unsupported; export updates the backup line
- [x] 3.3 e2e `personal.spec.ts`: export → "Last backup today"; seeded old record + 10 edited entries (fixed clock) → the notice, gone after reload; `?reset` keeps the date

## 4. Docs & ship

- [x] 4.1 Verify (targeted): `personal` / `settings` / `format` / `storagePersistence` tests, provider + panel tests, e2e `personal.spec` + `recovery.spec`; lint, `tsc -b`, format check
- [x] 4.2 `CLAUDE.md` Persistence: the reset exception lists `tvdash-personal-backup` (stay under 12 KB); README (Your take / Data panel), `docs/features.txt`, `CHANGELOG.md`, `docs/Claude_History.md` (why a raw key, why `updatedAt` instead of a counter), `docs/IDEAS.md` (remove `src/context/` P1 "Ask the browser to keep it" and "A backup nudge"; P3 auto-backup stays; "Last updated"), `docs/BUG_BACKLOG.md` header, version bump (`package.json` → `npx -y npm@11 install`)
