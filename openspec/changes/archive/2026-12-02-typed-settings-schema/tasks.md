## 1. Schema

- [x] 1.1 `src/utils/settingsSchema.ts`: `SETTINGS_SCHEMA`, `SettingKey`, `SettingValue<K>`, `readSetting`, `readSettingFrom`, `writeSetting`
- [x] 1.2 `settingsSchema.test.ts`: each key round-trips a valid value, garbage → the parser's default, unknown stored keys ignored, blocked storage → defaults

## 2. Callers

- [x] 2.1 `ShowsPage.tsx` (filters, showsView, filterPresets), `DashboardPage.tsx` (dashboardLayout), `CsvWarningBanner.tsx` (dismissedWarnings), `ThemeContext.tsx` (themeName, customTheme; listener via `readSettingFrom`)
- [x] 2.2 `eslint.config.js`: fence `getSettings` / `saveSetting` outside `settingsSchema.ts`, tests, fixtures, `themeBootScript.ts`; `grep -rn "getSettings\|saveSetting" src` shows only allowed files

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`; e2e `settings-sync`, `theme`, `shows-url`
- [x] 3.2 `CLAUDE.md` Persistence rule (readSetting / writeSetting, a schema row per setting), `Claude_History.md` (localStorage), `IDEAS.md` (remove Utils P1 "Typed settings schema"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.107
