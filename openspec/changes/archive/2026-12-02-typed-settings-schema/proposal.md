## Why

`getSettings()` returns `Record<string, unknown>` and every caller pairs it with its own parser (`parseFilters`, `parseThemePreference`, `parseCustomTheme`, `parseShowsView`, `parseDashboardLayout`, `parsePresets`, `parseDismissedWarnings`); `saveSetting(key, value)` takes any string key and any value, so a typo or wrong shape compiles. Fourth of 16 changes for `IDEAS.md` → Utils; covers P1 "Typed settings schema".

## What Changes

- New `src/utils/settingsSchema.ts`: `SETTINGS_SCHEMA = { filters: parseFilters, themeName: parseThemePreference, customTheme: parseCustomTheme, showsView: parseShowsView, dashboardLayout: parseDashboardLayout, filterPresets: parsePresets, dismissedWarnings: parseDismissedWarnings }` — each entry a parser `(raw: unknown) => T` that already returns the default for bad input.
- `readSetting(key)` → the validated `T`; `writeSetting(key, value: T)`; `readSettingFrom(settings, key)` for `subscribeSettings` listeners. Keys and value types come from the schema.
- Every caller switches to them; `getSettings` / `saveSetting` stay in `settings.ts` (import-free, the boot script's) but app code outside `settingsSchema.ts` no longer imports them (lint fence).
- No stored format change; no user-visible change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- New `settingsSchema.ts` (+ test); `ShowsPage.tsx`, `DashboardPage.tsx`, `CsvWarningBanner.tsx`, `ThemeContext.tsx`; `eslint.config.js` (fence `getSettings` / `saveSetting` to `settingsSchema.ts`, tests and the boot script).
- `CLAUDE.md` Persistence rule: "read / write settings with `readSetting` / `writeSetting`; a new setting = a `SETTINGS_SCHEMA` row".
- Docs: `Claude_History.md` (localStorage), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.107.
