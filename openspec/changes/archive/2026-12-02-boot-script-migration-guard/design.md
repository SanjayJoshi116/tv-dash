## Context

The boot script is a generated string (`tvdash-theme-boot` Vite plugin) built from import-free `themes.ts` / `settings.ts`. Its test already evaluates it against a stubbed `localStorage` / `matchMedia` / `document`. `migrateStored(raw, migrations?)` takes an injectable migration list.

## Goals / Non-Goals

**Goals:** a CI failure the moment boot and app could disagree.
**Non-Goals:** making the boot script run migrations now (it would have to inline `migrateSettings` into the string — revisit only when a real theme-key migration lands).

## Decisions

- **Parity, not inspection:** compare outcomes (the colors the script applies vs `THEMES[resolved]` from the app path), so the test catches any migration that changes theme reading, not just renames.
- **Fake future migration in the test:** inject a migration that renames `themeName` → `theme` through `migrateStored`'s parameter and assert the parity check *fails* — proves the guard works.
- **Version constant:** cheap tripwire beside parity; message: "settings version bumped — check themeBootScript reads migrated keys, then update BOOT_SETTINGS_VERSION".

## Risks / Trade-offs

- [Guard only as good as the samples] → samples cover every built-in, System, Custom × base, missing and garbage.
