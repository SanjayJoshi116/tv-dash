## Why

The Shows search is a substring match: one typo ("breking bad", "sopranoes") lists nothing. `fuzzy.ts` already has `editDistance` and bigram `similarity` for not-found matching. Thirteenth of 16 changes for `IDEAS.md` → Utils; covers P3 "Fuzzy search". Kept narrow (the idea says "only if plain substring proves annoying"): typo tolerance only kicks in when the exact search finds nothing.

## What Changes

- When the search (after the accent-insensitive match) finds no show, the list falls back to close matches: shows with a name word or other search field word within a small edit distance of each query word.
- Fallback results are ranked by closeness (prefix > one edit > two edits), and a line above the results says "No exact matches for “x” — showing close matches". The chosen sort applies again as soon as an exact match exists.
- Other filters still apply on top of the fallback; the URL and saved filters are unchanged.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `shows-filters`: typo-tolerant fallback for a search with no exact match.

## Impact

- `src/utils/fuzzy.ts` (`closeMatchScore`), `src/utils/showFilters.ts` (fallback path), `src/pages/ShowsPage.tsx` (notice line, result count announcement); tests + e2e `shows` case.
- Docs: `Claude_History.md` (Shows search), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.116.
