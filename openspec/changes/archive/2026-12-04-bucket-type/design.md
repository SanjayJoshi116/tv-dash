## Context

`derive.ts` distributions feed `chartRows(data)` (one pass per load) and the `CHARTS` registry (`table` + `render` per chart). Stats export writes chart rows to CSV.

## Goals / Non-Goals

**Goals:** one row shape for every distribution; registry rows stop restating accessors.
**Non-Goals:** a single generic chart component (charts differ in kind: pie / bar / line); changing any computed value or label.

## Decisions

- **`key` / `value`** names (not `name` / `count`): neutral for years, ranges and genres, and `value` already is the pie / bar data key.
- **Extras via the second parameter**, not optional fields: rating buckets keep `min` / `max` (drill targets), decades keep `from` / `to`; types stay exact.
- **Units stay out of the type:** hours vs count vs pct is the registry row's `column` / format — the value is a number.
- **Export:** the stats export maps `key` / `value` to today's headers in `exportData.ts` (headers are a user-visible contract; a test pins them).

## Risks / Trade-offs

- [Wide rename across charts / tests] → compile-driven; chart e2e (`chart-table`, `stats`) run after.
- [Recharts `dataKey` strings aren't type-checked] → a `BUCKET_KEYS = { key: 'key', value: 'value' } as const` constant used for every `dataKey`.
