## Context

`PAPA_OPTIONS = { header: true, skipEmptyLines: true, delimiter: ',' }`; rows are read by canonical header via the private `HEADER` map; `REQUIRED_COLUMNS` checked in `finish(cols)` against `results.meta.fields`. The worker uses the same `parseSeriesCsv`.

## Decisions

- **`headerKey(h) = h.trim().replace(/\s+/g, ' ').toLowerCase()`**; a module-level `Map<key, canonical>` built from `CSV_COLUMNS` headers + aliases (a duplicate key across columns fails a test).
- **`transformHeader` is stateless** (`canonicalHeader`): Papa 5.5 can call it more than once per header, so per-parse "already used" tracking marked every column a duplicate. Duplicates are handled by Papa itself: it renames a repeated header `Name_1` (and logs a `console.warn`), so the first column keeps the canonical name.
- **Aliases are data on `CSV_COLUMNS`** (`aliases?: readonly string[]`), so the one column table stays the one place; `series-search.py`'s `FIELDNAMES` check compares only `header`.
- **No fuzzy matching** — explicit aliases only; a typo still reports missing columns.

## Risks / Trade-offs

- [Papa's `transformHeader` also receives the index; BOM already stripped] → covered by an Excel-BOM + padded-header test.
- [An alias collides with a future real column name] → the uniqueness test fails first.
