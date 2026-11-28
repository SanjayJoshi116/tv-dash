## 1. Model + pipeline

- [x] 1.1 `types/filters.ts`: `rating`, `years`, `languages`, `networks`, `genreMode`
- [x] 1.2 `derive.ts`: export `languageName`, add `yearBounds`, `uniqueNetworks` (+ tests)
- [x] 1.3 `showFilters.ts`: `parseFilters` defaults, `sanitizeFilters` (drop unknown languages / networks, clamp years → `null` at full span), filter steps, `genreMode`, codec (`rating`, `years`, `lang`, `network`, `genreMode`)
- [x] 1.4 Tests: each filter alone + combined; unknown values excluded only while a range is active; `any` vs `all`; codec round trip; malformed ranges (`9-3`, `a-b`, `-1-11`, `5`), unknown `genreMode`; old saved filters load inactive

## 2. UI

- [x] 2.1 `FilterBar.tsx`: "More filters" toggle with active count + `aria-expanded` / `aria-controls`; panel with two range sliders (commit on change complete, handle labels), language + network multi-selects, genre mode `Segmented`; chips + Reset; auto-open when an extra filter is active on mount
- [x] 2.2 `showsLink.ts`: `network` option; `ShowDetailPage.tsx` network tags use it

## 3. Tests

- [x] 3.1 e2e (`shows`): rating 8–10 excludes unknown; full-range years keep unknown; language multi; network; Crime + Mystery Any vs All counts; collapsed panel badge + chip; URL round trip + reversed range corrected; form-field ids include every new control; Show Detail network link → network filter (no keyword-only match). Add `TEST_CSV` rows via `csv()` where needed (language, network, unknown year)

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`; FilterBar at 375 / 768 / 1280px
- [x] 4.2 `CLAUDE.md` (Form fields, `languageName`, Tests), `IDEAS.md` (→ Completed; Utils `Intl.DisplayNames` idea now only touches `languageName`), `CHANGELOG.md`, `features.txt`, README, version bump
