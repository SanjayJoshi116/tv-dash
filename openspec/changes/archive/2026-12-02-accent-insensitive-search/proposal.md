## Why

Shows search suggestions, the quick switcher and 404 matching fold accents (`normalizeText`, `fuzzy.ts`), but the Shows `q` filter matches `toLowerCase()` text from `getTvIndex(data).search`: "pokemon" is suggested yet filters to nothing. Third of 16 changes for `IDEAS.md` → Utils; covers P1 "Accent-insensitive Shows search".

## What Changes

- `tvIndex.ts` builds each show's search text with `normalizeText` instead of `toLowerCase()`.
- `showFilters.ts` normalizes the query with `normalizeText` before the substring match.
- No URL or saved-filter change: `q` keeps the user's text as typed.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `shows-filters`: the search filter ignores case and accents, like its suggestions.

## Impact

- `src/utils/tvIndex.ts`, `src/utils/showFilters.ts` (+ tests); `fuzzy.ts` unchanged.
- Docs: `Claude_History.md` (Key Conventions / Shows search), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.106.
