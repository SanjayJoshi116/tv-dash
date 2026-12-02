## Why

The CSV is TMDB data plus watch progress — there's nowhere for the user's own view of a show: which ones they love, what *they* would rate it, notes ("wait for S3 to finish", "stopped at the wedding episode"), or that they gave up on it. Gave-up shows keep cluttering Continue Watching and the "What should I watch?" picker forever. Keeping this next to the CSV (not in it) leaves the generator's file untouched and works with any data source from `add-local-csv-source`. Last of six sequential Context changes; covers `IDEAS.md` → Context P2 "Personal overlay layer".

## What Changes

- Per show, the user can mark a **favorite**, give **their own rating** (½ to 5 stars, shown as 1–10), mark it **dropped**, and write **notes** (up to 2,000 characters). Stored in this browser, keyed by TV ID, never written into the CSV.
- Show Detail gets a "Your take" card with these controls; the rating line reads "You 8 · TMDB 7.6". Notes save automatically as you type.
- Show cards and table rows mark favorites (heart) and dropped shows ("Dropped"); the descriptive link name includes them.
- Shows gets a "Mine" filter — Favorites / Rated by me / Dropped — in the URL (`?mine=`) and in saved views like other filters.
- Dropped shows are left out of Continue Watching, Not Started and the watch picker (still counted everywhere else; a show is "dropped" by choice, not by progress).
- The Data panel offers **Export my notes** (JSON) and **Import** (merge — the newer edit of each show wins), since browser storage can be cleared.
- Changes in one tab appear in other open tabs.
- Personal data is **not** cleared by "Reset saved settings" / `?reset` (it's user content, not a setting); the Data panel has "Delete my notes…" with a confirmation.

## Capabilities

### New Capabilities
- `personal-data`: favorites, own rating, dropped flag, notes; their display, Shows filter, effect on Dashboard lists, export / import, cross-tab sync, deletion.

### Modified Capabilities
- `shows-url-state`: the `mine` parameter joins the Shows URL state.

## Impact

- New `src/types/personal.ts`, `src/utils/personal.ts` (parse / merge / export, pure), `src/context/PersonalProvider.tsx` + `usePersonal.ts`, `src/utils/settings.ts` (`PERSONAL_KEY`, read / write / subscribe helpers), `App.tsx` (provider stack).
- UI: new `src/pages/showDetail/PersonalCard.tsx`, `ShowCard` / `ShowTable` (badges), `derive.ts` `showAccessibleName`, `FilterBar` + `showFilters.ts` (`mine` filter, codec, chips, `extraFilterCount`), `filterPresets.ts` (parse keeps `mine`), Dashboard `ContinueWatching` / `NotStartedList` / `WatchPicker` (`picker.ts` exclusion), `DataSourceButton` (export / import / delete).
- Tests: `personal.test.ts`, `showFilters.test.ts`, `picker.test.ts`, `settings.test.ts`, provider test (debounced notes, cross-tab); e2e `personal.spec.ts`.
- Docs: `CLAUDE.md` (storage: second localStorage key + reset exception, form-field ids, data flow), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README, version 0.4.71.
