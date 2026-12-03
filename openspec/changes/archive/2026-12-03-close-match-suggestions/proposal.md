## Why

The Shows list falls back to close matches (v0.4.116), but the search dropdown and the quick switcher go blank on a typo ("braking bad"). Tenth of 12 changes for `IDEAS.md` → Utils; covers P3 "Close matches in the suggestions".

## What Changes

- `suggest(index, text)` returns, when it finds no show-name suggestion, the best close match by `closeMatchScore` (over the shows' name words) as a separate `didYouMean` entry; never when an exact show suggestion exists.
- FilterBar's search dropdown shows it as "Did you mean <Name>?" below the exact groups; choosing it opens the show (a `ShowLink`, like other show suggestions).
- The quick switcher shows the same entry at the end of its results.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `shows-filters`: search suggestions offer a close match on a typo.
- `quick-switcher`: results offer a close match on a typo.

## Impact

- `src/utils/suggestions.ts`, `fuzzy.ts` (word lists reuse), `FilterBar.tsx`, `QuickSwitcher.tsx` (+ unit tests, e2e `shows`, `quick-switcher`).
- Docs: `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Close matches in the suggestions"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.129 (`package.json` → `npx -y npm@10 install`)
