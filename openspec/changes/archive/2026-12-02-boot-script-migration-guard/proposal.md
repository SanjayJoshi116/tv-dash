## Why

`themeBootScript.ts` reads `themeName` / `customTheme.base` straight from the stored JSON and never runs `migrateSettings`. Harmless while `MIGRATIONS` is the identity, but the first migration that renames or reshapes a theme key would make first paint disagree with the app (a theme flash on every load until the next save). Second of 12 changes for `IDEAS.md` → Utils; covers P2 "Boot script vs migrations".

## What Changes

- A guard test (`themeBootScript.test.ts`): for every stored version `0…SETTINGS_VERSION - 1` and a set of theme samples (each built-in name, `system`, `custom` with each base, missing, garbage), running the boot script on the stored object and running the app's `migrateSettings` + `readSettingFrom('themeName' / 'customTheme')` must pick the same theme colors.
- `BOOT_SETTINGS_VERSION` constant in `themeBootScript.ts` with a test asserting it equals `SETTINGS_VERSION`, failing with a message that points at the boot script — bumping the settings version forces a look at first paint.
- No behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/themeBootScript.ts` (one constant), `src/themeBootScript.test.ts`.
- Docs: `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P2 "Boot script vs migrations"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.121 (`package.json` → `npx -y npm@10 install`)
