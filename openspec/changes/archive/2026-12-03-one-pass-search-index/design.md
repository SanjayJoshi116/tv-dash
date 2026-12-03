## Context

`tvIndex.ts` builds `search: Map<TvSeries, string>` lazily: per field `normalizeText`, joined with `'\n'` — per field because `normalizeText` turns `'\n'` into a space (whitespace collapse), which would let "breaking bad" match across "…Breaking" + "Bad…" fields. `searchWords` (close-match fallback) splits the same text.

## Decisions

- **Option on `normalizeText`**: when `keepNewlines`, the whitespace-collapse step treats `\n` as a hard separator (collapse runs of spaces / tabs only, trim around each `\n`, drop empty lines). Everything else (NFD, accent strip, punctuation → space, lower-case) is shared code, so query and index can't drift.
- **Equivalence test**: for the fixture library + property-generated rows (reuse `parseSeriesCsv.property.test.ts` arbitraries if exported, else a small generator), the one-pass text equals the per-field text exactly.
- **Bench**: index build at 1k / 10k / 50k rows on a fresh array, numbers into `Claude_History.md` § Tests.

## Risks / Trade-offs

- [A field containing a literal newline (Overview isn't indexed; names could)] → per-field today folds it to a space; one-pass must too: replace `\n` inside each field with a space before joining (cheap string replace, no normalize).
