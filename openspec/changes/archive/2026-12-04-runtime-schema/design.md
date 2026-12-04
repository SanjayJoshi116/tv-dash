## Context

`SETTINGS_SCHEMA` maps each setting key to a parse function returning a valid value or the default. Personal-data import validates a JSON file (entries, `updatedAt`, notes length). Each parse function hand-checks `typeof` and ranges, and the TypeScript type is declared separately.

## Goals / Non-Goals

**Goals:** for persisted / imported JSON, one schema per shape gives both the type and the validation.
**Non-Goals:** CSV parsing, URL codec, the theme boot script.

## Decisions

- **valibot over zod:** per-function imports tree-shake to ~1–3 KB for this many schemas; zod's core is ~13 KB gzip.
- **Fallback semantics kept:** `safeParse` → `success ? output : default`; per-field fallback (today `parseFilters` repairs one bad field and keeps the rest) uses `v.fallback(schema, default)` on each field, so a single bad field doesn't reset the whole record.
- **Ranges / lengths** (`myRating` 1–10 integer, notes ≤ `PERSONAL_NOTES_MAX`, hex colors) as pipes (`v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(10))`).
- **Existing tests are the contract:** the current parse-function tests run unchanged against the schema-backed versions; any diff in output is a bug in the conversion.
- **Gate measurement:** `npm run build` gzip totals before / after, recorded in the CHANGELOG entry either way.

## Risks / Trade-offs

- [Gate fails] → revert the code, keep the measurement; the idea leaves `IDEAS.md` as "measured, rejected".
- [A new dependency for the supply chain] → one small, zero-dependency package; pinned via the lock file.
