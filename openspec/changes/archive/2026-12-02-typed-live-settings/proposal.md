## Why

Cross-tab sync is the one settings path that still hands app code a raw object: `ThemeContext`'s storage listener reads `settings.themeName` and hand-codes "missing → System, invalid → ignore", because `parseThemePreference` maps both to System. The next live-synced setting would copy the pattern. First of 12 changes for `IDEAS.md` → Utils; covers P2 "Typed live settings".

## What Changes

- `subscribeSetting(key, listener)` in `settingsSchema.ts`: the listener gets `{ value: SettingValue<K>, stored: boolean }` per other-tab write — `stored: false` when the key is absent (a reset), the schema default as `value`; a stored but invalid value is not delivered (`listener` not called), so garbage never looks like a reset.
- Schema rows gain an optional strict parser (`strict?: (raw) => T | undefined`) for keys whose "invalid" differs from "missing"; `themeName` uses `isThemePreference`. Without one, the lenient parser decides and every write is delivered.
- `ThemeContext` uses `subscribeSetting('themeName' …)` and `subscribeSetting('customTheme' …)` instead of reading the raw object.
- `subscribeSettings` joins `getSettings` / `saveSetting` in the lint fence (allowed in `settingsSchema.ts` and tests only).
- No behavior change (`skip_specs`): the theme follows other tabs exactly as before.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/settingsSchema.ts` (+ test), `src/ThemeContext.tsx`, `eslint.config.js`.
- Docs: `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P2 "Typed live settings"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.120 (`package.json` → `npx -y npm@10 install`)
