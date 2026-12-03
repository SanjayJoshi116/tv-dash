## Context

`transformHeader = canonicalHeader` is stateless (Papa may call it more than once per header — a per-parse "first wins" set broke every load before). Duplicate resolved names → Papa renames the later one (`Name_1`). BOM stripped before parse; `parseSeriesCsv` is the only driver (step mode), worker runs the same code.

## Decisions

- **Decide before Papa sees the header:** `beforeFirstChunk(chunk)` reads the first record of the first chunk (with a small quote-aware split via `Papa.parse(firstLine, { preview: 1 })`), computes `resolved: string[]` (canonical per column, alias columns that lose to an exact header → a sentinel like `__alias_ignored_<i>`), stores it in a closure for this parse, and `transformHeader(h, i)` returns `resolved[i]`. Index-based, so repeated calls are idempotent.
- **Header row longer than one chunk** (absurd) → fall back to `canonicalHeader` (today's rule).
- **Privatize** `headerKey` / `CANONICAL_HEADER`; their tests assert behavior instead (each alias parses into its field, each canonical header beats each alias, a key mapping to two columns would make one of those fail).

## Risks / Trade-offs

- [Quoted header with a newline in the first chunk] → `Papa.parse(…, { preview: 1 })` on the chunk handles quotes.
