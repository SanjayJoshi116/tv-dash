## Why

`languageName(code)` (`derive.ts`) names only the 10 ISO codes in `LANGUAGE_NAMES`; every other language shows as a bare code (`TR`, `DA`, `SV`) in the Statistics language chart, the Shows language filter and its chips, and preset labels. Show Detail's meta row shows the raw code for every language. First of 16 sequential changes for `IDEAS.md` → Utils; covers P1 "`Intl.DisplayNames` for languages".

## What Changes

- `languageName(code)` uses `Intl.DisplayNames(['en'], { type: 'language' })` (one cached instance), so any valid ISO code gets an English name. A code it rejects (`RangeError`) or echoes back unchanged → the uppercase code, as today.
- `LANGUAGE_NAMES` is deleted.
- Show Detail's language tag shows `languageName(series.language)` (the code stays in its `title`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `shows-filters`: language options and chips are named for every ISO code, not just ten.

## Impact

- `src/utils/derive.ts` (+ test), `src/pages/ShowDetailPage.tsx`; callers (`FilterBar`, `filterPresets.ts`, `languageDistribution`) unchanged.
- Docs: `Claude_History.md` (Shared Constants / derive), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.104.
