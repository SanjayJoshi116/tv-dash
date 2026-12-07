## Why

Shows' Genre, Status, Language and Network options come from the whole library, so a combination that leads to "No shows" is only found by trying it (pick Western, then Japanese: nothing). Showing how many shows each option would match, given the other active filters, answers that before the click.

## What Changes

- Each Genre, Status, Language and Network option on Shows shows how many shows it would match with the other active filters ("Drama · 42"); the count respects the genre match mode (All / Any)
- An option that would match nothing is dimmed, never removed or disabled; a selected option always stays listed
- No counts while the results are close matches (the typo fallback) or while only a big file's first rows are in (progressive first paint, no totals then)
- Option order, the chips, the URL and saved filters are unchanged; Statistics' scope bar (`StatsScopeBar`) is not part of this change

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `shows-filters`: new requirement "Filter options show how many shows they match"

## Impact

- `src/utils/showFilters.ts`: a pure `facetCounts(data, filters, index, personal)` helper (+ `showFilters.test.ts` cases)
- `src/pages/ShowsPage.tsx`: memoizes the counts on the deferred filters and passes them to `FilterBar`
- `src/components/FilterBar.tsx`: a `counts` prop; the four Selects render counts in their dropdown options (`optionRender`), labels via `formatCount`
- e2e `shows.spec.ts` (one case on `TEST_CSV`); README / `features.txt`
- No new dependency, no setting, no URL change
