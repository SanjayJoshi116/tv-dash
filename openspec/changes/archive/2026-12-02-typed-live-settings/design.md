## Context

`subscribeSettings(listener)` (`settings.ts`) parses the stored JSON and calls `listener(settings)` — `{}` on removal / clear, not called for corrupt JSON. `SETTINGS_SCHEMA` rows are plain parsers `(raw) => T` that never fail (default on garbage). `ThemeContext` needs three outcomes for `themeName`: missing → System, valid → it, invalid → keep current; `customTheme` needs only the lenient parse, and skips while its own save is pending.

## Goals / Non-Goals

**Goals:** one typed entry point for other-tab updates; the raw API fenced like reads / writes.
**Non-Goals:** live-syncing more settings (Shows filters stay deliberately not live); changing `subscribeKey` / storage-event handling.

## Decisions

- **Per-key subscription, not a typed whole object.** `subscribeSetting(key, cb)` wraps `subscribeSettings` and delivers that key's validated value on every other-tab save. No "changed since last event" filter: own writes fire no event, so a filter would miss another tab changing the value back to what this tab last saw. Callers' setState already skips no-op updates.
- **`stored` flag instead of `undefined` value.** Keeps `value: SettingValue<K>` always valid; callers that care about a reset (theme → System) check `stored`.
- **Strict parser is opt-in per row** (`SETTINGS_SCHEMA` becomes `{ parse, strict? }` objects or a parallel `STRICT` map). Choose the parallel `STRICT_PARSERS: Partial<Record<SettingKey, (raw) => unknown | undefined>>` map so `SettingValue<K>` (`ReturnType` of the row) keeps its type and existing rows don't churn.
- **Lint:** add `subscribeSettings` to the `importNames` of the existing settings fence; `settingsSchema.ts` already exempt.

## Risks / Trade-offs

- [Tests that drive `subscribeSettings` directly] → they're exempt from the fence; keep them, add `subscribeSetting` tests next to them.
