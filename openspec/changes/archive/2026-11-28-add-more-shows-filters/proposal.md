## Why

Shows can only be narrowed by text, genre (AND only), status and progress. Common questions — "well-rated shows I haven't started", "90s shows", "everything on HBO", "non-English shows", "Crime *or* Mystery" — need filters the data already supports. Chart drill-down and scoped statistics (next changes) also need decade / network / language filters to land on. `IDEAS.md` → Pages P2 ("More Shows filters").

## What Changes

- New Shows filters: rating range (0–10), first-air-year range (library min–max), language (multi-select, display names), network (multi-select, options from the data), and a genre match mode toggle **All** (today's AND, default) / **Any** (OR).
- They live in a "More filters" panel that expands below the main filter row, with a count of active extra filters on its toggle; each active one gets a chip, Reset clears them, they're saved and mirrored in the URL like the existing filters.
- A narrowed rating or year range excludes shows whose value is unknown; the full range includes them.
- Cross-navigation: network links on Show Detail now open the network filter instead of a text search (exact match).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `shows-filters`: adds rating range, year range, language, network and genre match mode requirements.
- `shows-url-state`: the URL also carries the new filters.
- `cross-navigation`: network links filter by network instead of searching.

## Impact

- `src/types/filters.ts` (`Filters` + `GenreMode`), `src/utils/showFilters.ts` (filter steps, `parseFilters`, codec), `src/utils/derive.ts` (`languageName(code)` exported from the existing `LANGUAGE_NAMES` lookup, `yearBounds(data)`, `uniqueNetworks(data)`), `src/components/FilterBar.tsx` (panel, `Slider` range ×2, `Select` ×2, `Segmented`), `src/utils/showsLink.ts` (`network` option), `src/pages/ShowDetailPage.tsx`.
- No new dependencies (antd `Slider`). Every new field has an `id` / `name`.
- Depends on `add-progress-filter` and `add-cross-navigation-links`.
- Docs: `CLAUDE.md` (Form fields list, Tests), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README.
