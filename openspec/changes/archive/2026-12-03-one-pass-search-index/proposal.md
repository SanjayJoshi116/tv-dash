## Why

Since 0.4.106 the search index runs `normalizeText` once per field (name, actors, keywords, genres, creators, networks — ~3.2k calls for 161 rows) when Shows first searches. Joining the fields first and normalizing once per show cuts that ~20×; it matters only at a few thousand rows (opened local files). Seventh of 12 changes for `IDEAS.md` → Utils; covers P3 "Search index in one pass".

## What Changes

- `normalizeText(s, { keepNewlines: true })` (or a sibling `normalizeFields`) folds case / accents / punctuation like today but keeps `\n` as the field separator; `tvIndex.ts` builds each show's search text with one call.
- A normalized query never contains `\n`, so a query still can't match across two fields; the close-match word list is derived from the same text.
- No behavior change (`skip_specs`); a bench case in `derive.bench.ts` (or a new `tvIndex.bench.ts`) records before / after.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/fuzzy.ts`, `src/utils/tvIndex.ts` (+ tests, bench).
- Docs: `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Search index in one pass"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.126 (`package.json` → `npx -y npm@10 install`)
