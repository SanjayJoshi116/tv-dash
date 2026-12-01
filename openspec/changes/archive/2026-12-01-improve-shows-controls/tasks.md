## 1. Pure logic

- [x] 1.1 `utils/filterPresets.ts`: `parsePresets`, `addPreset`, `removePreset`, `presetSummary` + tests (non-array, bad entries, name trim / length, dedupe, limit 12, replace by name, `constructor` names, old filters shape)
- [x] 1.2 `showFilters.ts`: `PageSize`, `parsePageSize('all')`, codec `size=all` without `page` + tests (round trip, invalid sizes)

## 2. FilterBar

- [x] 2.1 Extract `FilterControls`; below `sm`: search + `#shows-filters-button` (count badge) + chips, controls in `#shows-filters-drawer` (`useSuspendShortcuts`)
- [x] 2.2 Result count in an `aria-live="polite"` region
- [x] 2.3 `FilterBar.test.tsx` (jsdom): chip close removes only that filter; result count region has `aria-live`; phone breakpoint renders the Filters button (stubbed `matchMedia`)

## 3. Saved views

- [x] 3.1 `FilterPresets.tsx` (chips, apply, delete with confirm) + Save view modal (`#shows-save-view`, `#shows-view-name`); `settings.ts` field `filterPresets`
- [x] 3.2 `ShowsPage`: load once per mount, save at once, apply via `handleFiltersChange(sanitizeFilters(…))`

## 4. Show all

- [x] 4.1 `ShowsPage`: page-size `Select` `#shows-page-size` incl. All; `paged` = all; Pagination hidden for All; clamp logic skips All
- [x] 4.2 `Content` gets `id="app-content"`; `ShowGrid` windowing for All (> 96 cards): measured rows, spacers, rAF scroll listener, pending focus for off-screen keyboard targets, one Tab stop kept
- [x] 4.3 `ShowTable`: All renders every row

## 5. Tests

- [x] 5.1 e2e `shows.spec.ts` at 375px: first card within the first viewport, Filters drawer → Drama → "Filters (1)" + chip; desktop unchanged
- [x] 5.2 e2e saved views: save Crime + Not started → chip → reload → apply on `/shows` → filtered + Back → unfiltered; delete → gone after reload; corrupt `filterPresets` → page fine; `?reset` clears
- [x] 5.3 e2e show all (own 300-row CSV): `size=all` in URL, DOM card count < 300 while scrolled to top, scroll to bottom → last show visible, Ctrl+End from card 0 → last card focused, show → Back keeps the scroll position; `shows-url` invalid `size` corrected
- [x] 5.4 Existing `shows`, `shows-url`, `export`, `skeletons` e2e pass

## 6. Verify & docs

- [x] 6.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 6.2 `CLAUDE.md` (Shows URL state `size=all`, Shows filtering phone layout + presets, localStorage `filterPresets`, `#app-content`, form-field ids, Tests), `IDEAS.md` (four ideas → Completed; Component tests partly), `CHANGELOG.md`, `features.txt`, README, version 0.4.62
