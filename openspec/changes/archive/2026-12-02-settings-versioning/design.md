## Context

`getSettings()` parses `tvdash-settings` (plain object or `{}`); `saveSetting` read-modify-writes the whole object. `subscribeSettings` hands other tabs' objects to listeners. The boot script imports `settings.ts` for `SETTINGS_KEY` and reads `themeName`.

## Decisions

- **`migrateSettings(raw): Settings`** (pure, exported for tests): `v` = `raw.v` if a non-negative integer, else 0; apply `MIGRATIONS[v..]` in order; set `v = SETTINGS_VERSION`. `v > SETTINGS_VERSION` → returned unchanged.
- **Where:** inside `parseSettings` → `getSettings()` and `subscribeSettings` both see migrated objects. No eager write on read (reads stay side-effect free, two tabs can't race a migration); the first `saveSetting` persists the migrated form.
- **Downgrade safety:** `saveSetting` on a newer-`v` object keeps that `v` and the unknown keys (spread) — an old build never strips a new build's settings.
- **Migration 0 → 1** is identity + stamp: today's shape is v1.
- **Tests** register a fake migration via an injectable list (`migrateSettings(raw, migrations = MIGRATIONS)`) to prove ordering and the newer-`v` rule.

## Risks / Trade-offs

- [A migration throws on odd input] → each step wrapped; a throw → return the unmigrated object (parsers then default the bad keys, as today).
