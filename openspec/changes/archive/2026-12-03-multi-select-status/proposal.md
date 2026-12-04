## Why

Status is the one Shows filter still single-valued (`status: string`); "Returning Series or In Production" needs two visits. Genres, languages and networks already take several values. 7 of 13 changes for `IDEAS.md` → Types; covers P2 "Multi-select status".

## What Changes

- `Filters.status: string` → `statuses: readonly string[]` (any-of match). URL: repeated `?status=` (an old single `?status=Ended` link reads as one value, so links keep working). FilterBar status `Select` becomes `mode="multiple"`; one active-filter chip per status.
- Saved filters and saved views (presets) migrate through a new `MIGRATIONS` step (settings v1 → v2): `status: ''` → `statuses: []`, `status: 'X'` → `statuses: ['X']`.
- Statistics scope (`Scope`) follows (`statuses`); `showsLink({ status })` (Show Detail, sidebar) keeps a single-value input.
- Stale statuses (not in the data) are dropped one by one, like genres.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `shows-url-state`: status takes several values; old single-value links and stale values handled.
- `shows-filters`: status filter is multi-select (any of the selected statuses).
- `filter-presets`: saved views from before keep their status.

## Impact

- `types/filters.ts`, `utils/showFilters.ts` (defaults, codec, sanitize, filter step, `Scope`), `FilterBar.tsx`, `filterPresets.ts`, `settings.ts` (`MIGRATIONS`), `settingsSchema.ts`, `showsLink.ts`, Statistics scope, export / summary text that names the status filter, e2e (`TEST_CSV` already has several statuses).
- Docs: `Claude_History.md`, `IDEAS.md` (remove Types P2 "Multi-select status"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.154 (`package.json` → `npx -y npm@10 install`)
