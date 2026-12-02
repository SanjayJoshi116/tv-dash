## Context

`parseSeriesCsv(text)` returns `{ rows, warnings }` or throws (file-level). `csv()` / `row()` build text with proper quoting. Column kinds: `id`, `string`, `optString`, `seasons`, `optNumber`, `number`, `list`, `numberList`, `poster` (after `poster-url-allow-list`).

## Decisions

- **Properties:**
  1. Any row of arbitrary cell strings with a valid `TV ID` → parses without throwing, 1 row.
  2. `optNumber` / `seasons` fields are `null` or finite > 0; `number` fields finite; never `NaN`.
  3. `optString` blank / `N/A` → `null`.
  4. `seasonsWatched` strictly positive integers, no duplicates.
  5. Lists: no blank entries, no duplicates, each trimmed.
  6. Text fields round-trip: `toSeries` of `Papa.unparse`d text (with a formula-guard-free prefix) returns the same string; a guarded `'=` cell loses only its apostrophe.
  7. Arbitrary IDs: rows with invalid / duplicate IDs are skipped with a warning and never fatal unless all are skipped.
- **Generators via `fc.oneof`** of meaningful classes + `fc.string({ unit: 'grapheme' })` so unicode and emoji appear.
- **Determinism:** fixed seed + 200 runs keeps the suite < 2 s; `FC_SEED` / `FC_RUNS` env override for local hunts.
- **Node environment** (no jsdom).

## Risks / Trade-offs

- [Finds a real bug mid-change] → fix in this change only if trivial; otherwise record in `BUG_BACKLOG.md` with the counterexample and `it.fails` it.
