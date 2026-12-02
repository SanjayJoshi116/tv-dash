## 1. Migrations

- [x] 1.1 `settings.ts`: `SETTINGS_VERSION = 1`, `MIGRATIONS` (0 → 1 stamp), `migrateSettings(raw, migrations?)`; applied in `parseSettings`; `saveSetting` writes `v`
- [x] 1.2 Tests: unversioned → v1 with same keys; fake 1 → 2 rename applied in order; `v` newer than known → untouched and preserved on save; bad `v` (`-1`, `'1'`) → treated as 0; a throwing step → unmigrated object
- [x] 1.3 `settingsSchema.ts` / callers: `v` never read as a setting (type check)

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`; e2e `theme` (boot script first paint), `settings-sync`, `recovery` (`?reset`)
- [x] 2.2 `CLAUDE.md` Persistence rule (MIGRATIONS + version bump), `Claude_History.md` (localStorage), `IDEAS.md` (remove Utils P2 "Settings versioning"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.108
