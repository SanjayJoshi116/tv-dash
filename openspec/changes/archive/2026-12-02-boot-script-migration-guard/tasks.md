## 1. Guard

- [x] 1.1 `themeBootScript.ts`: export `BOOT_SETTINGS_VERSION = 1` (the version the script was written against)
- [x] 1.2 `themeBootScript.test.ts`: `BOOT_SETTINGS_VERSION === SETTINGS_VERSION` with the pointing message
- [x] 1.3 Parity test: each sample × each stored version → boot-applied colors equal the app path's (`migrateStored` + `readSettingFrom`)
- [x] 1.4 Negative test: an injected renaming migration makes the parity helper report a mismatch

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`
- [x] 2.2 `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P2 "Boot script vs migrations"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.121 (`package.json` → `npx -y npm@10 install`); `Claude_History.md` § Theme System notes the guard
