## Context

`settings.ts` and `themes.ts` must stay import-free (the theme boot script imports them). The parsers live next to their types: `showFilters.ts`, `themes.ts`, `dashboardLayout.ts`, `filterPresets.ts`, `settings.ts` (`parseDismissedWarnings`). Shows filters are intentionally not live across tabs; `ThemeContext` subscribes.

## Goals / Non-Goals

**Goals:** one table of persisted settings; typed reads / writes; validation stays in the existing tested parsers.

**Non-Goals:** versioning / migration (next change, `settings-versioning`); the sidebar key and personal data (own keys, own parsers).

## Decisions

- **Separate module** `settingsSchema.ts` (may import anything) on top of `settings.ts` — keeps the boot script's import graph unchanged.
- **Schema = parsers, not type guards:** each parser already maps garbage → default, so `readSetting` is `SETTINGS_SCHEMA[key](getSettings()[key])` and never throws. Type: `type SettingKey = keyof typeof SETTINGS_SCHEMA; type SettingValue<K> = ReturnType<(typeof SETTINGS_SCHEMA)[K]>`.
- **`readSettingFrom(settings, key)`** for a `subscribeSettings` listener (it receives the whole object) — same parser, no second read.
- **Fence with `no-restricted-imports`** (`importNames: ['getSettings', 'saveSetting']` from `(^|/)settings$`), exempting `settingsSchema.ts`, `*.test.*`, `*.fixture.*` and `themeBootScript.ts` — the same mechanism as the test-only fence.
- **Writes stay untyped on disk** (JSON); `writeSetting` only narrows the value type.

## Risks / Trade-offs

- [A parser returning a fresh object each call → effects keyed on it re-run] → callers already read once into state; unchanged.
- [Lint fence misses a dynamic import] → none exist; grep in tasks.
