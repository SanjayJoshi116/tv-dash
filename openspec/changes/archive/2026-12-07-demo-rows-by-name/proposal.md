## Why

`demoRow` (`src/demo/demoCsv.ts`) returns a 27-cell array that must follow `CSV_COLUMNS` order, with `"…"` quoting written by hand per cell. The header comes from `CSV_COLUMNS`, so a new column (always appended, optional) makes every demo row one field short: every row is skipped and the live demo (the public site's library since 0.4.187) shows nothing, while the build and the tests stay green. A reorder silently shifts values, and a name with a comma or a quote can't be written. It is also the base for the next two `src/demo/` changes: the edge rows of `clean-public-demo` (0.4.223) and the generated rows of `seeded-demo-library` (0.4.224) set arbitrary columns by name. 1 of 4 changes for `docs/IDEAS.md` → `src/demo/` (P2 "Rows by column name, not position").

## What Changes

- A demo row is a partial record keyed by CSV header; one function maps `CSV_COLUMNS` to cells (an unset column = empty cell) and quotes every cell through one RFC 4180 helper (quote when the value has a comma, quote, CR or LF; double inner quotes).
- `DemoShow`'s convenience fields and defaults stay (watched / total episodes, runtime → Total Runtime Watched, …); a row can also set any header directly.
- The demo data is unchanged: the new `DEMO_CSV` parses to the same rows and warnings as before (checked during apply), including the deliberately broken record.
- Refactor only: no behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none (refactor; skip_specs) -->

## Impact

- `src/demo/demoCsv.ts` only (`scripts/write-demo-csv.mjs` and `src/data/demoSource.ts` read `DEMO_CSV` unchanged).
- Docs: `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/demo/` P2 "Rows by column name, not position"), version 0.4.222 (`package.json` → the CLAUDE.md lock-file command).
