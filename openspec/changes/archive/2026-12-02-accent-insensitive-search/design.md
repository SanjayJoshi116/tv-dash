## Context

`getTvIndex(data).search` is a lazy `Map<TvSeries, string>` of name + actors + keywords + genres + creators + networks joined by `\n`, lower-cased. `applyFilters` lower-cases `filters.search` and tests `includes`. `normalizeText` = lower-case, NFKD, strip combining marks, every run of non-letters / digits → one space, trim.

## Decisions

- **Normalize per field, then join** with `\n` — `normalizeText` collapses whitespace, which would turn the `\n` separators into spaces and let a query match across two fields ("Drama Netflix"). Normalizing each part keeps the separator.
- **Query:** `normalizeText(filters.search)`; an empty result after normalizing = no filter (same as blank today).
- **Same function both sides** so suggestions (already `normalizeText`) and results agree by construction; a test pins that every suggestion for a query filters to ≥ 1 show.

## Risks / Trade-offs

- [Punctuation folding changes matches] → strictly more matches ("spider man" finds Spider-Man, "breaking  bad" finds Breaking Bad); a punctuation-only query normalizes to blank = no filter.
- [Index build cost] → NFD over ~160 rows × a few hundred chars, once per data array (WeakMap) — negligible.
