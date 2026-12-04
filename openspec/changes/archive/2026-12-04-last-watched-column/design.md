## Context

`CSV_COLUMNS` is the one column table (header, field, kind); `REQUIRED_COLUMNS` is a subset, so optional columns are already supported. The contract test reads `FIELDNAMES` from the `.py`. Dates are `YYYY-MM-DD`, parsed as UTC, displayed with `formatDate`.

## Goals / Non-Goals

**Goals:** the column end to end (generator, parser, type, one display, export).
**Non-Goals:** timeline / year-in-review features (future ideas built on it); changing "recent" ordering.

## Decisions

- **Column appended at the end of `FIELDNAMES` / `CSV_COLUMNS`** so older readers positionally reading earlier columns are unaffected.
- **Kind `date`** (existing): unreadable → `null` + `bad-date`-style notice from the raw cell (CLAUDE.md parser rule).
- **"Recent" stays row order:** a mix of dated and undated rows would reorder unpredictably; `rewatch-moves-row` keeps row order meaningful.

## Risks / Trade-offs

- [Old app versions reading a new CSV] → an extra unknown column is ignored by the parser's exact-header matching.
