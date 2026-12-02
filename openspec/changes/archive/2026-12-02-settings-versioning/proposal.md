## Why

Saved settings have no version. Renaming a key or reshaping a value today means the old value fails its parser and silently resets to the default — users lose their filters / layout / theme. Fifth of 16 changes for `IDEAS.md` → Utils; covers P2 "Settings versioning". Builds on `typed-settings-schema`.

## What Changes

- The settings object carries `v` (`SETTINGS_VERSION = 1`). `settings.ts` gets an ordered `MIGRATIONS` list (`v` → `v + 1`, pure functions on the raw object); the first one (0 → 1) only stamps the version.
- `getSettings()` migrates an older object in memory; `saveSetting` writes the migrated object with the current `v`. A newer `v` (the user opened an older build) is read as-is and never rewritten down.
- `v` is not a setting: the schema never exposes it; `resetSettings()` already removes the whole key.
- No user-visible change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/settings.ts` (+ test; stays import-free — the boot script runs migrations too, harmlessly, since it only reads `themeName`).
- `CLAUDE.md` Persistence rule: "a renamed / reshaped setting = a `MIGRATIONS` step + `SETTINGS_VERSION` bump".
- Docs: `Claude_History.md` (localStorage), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.108.
