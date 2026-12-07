## 1. Helper

- [x] 1.1 `facetCounts(data, filters, index, personal)` + `FacetCounts` type in `src/utils/showFilters.ts` (per facet: `filterShows` with that facet cleared, then `countBy`; genres per match mode as in design.md)
- [x] 1.2 `showFilters.test.ts`: counts with no filter; a facet ignores its own selection; other filters narrow counts; All vs Any genre counts; multi-network shows count per network; search included; agreement property: for every option, its count equals `filterShows` with that option chosen (single-select facets) on a fixture library

## 2. UI

- [x] 2.1 `ShowsPage.tsx`: memo `facetCounts` on `deferredFilters` (search index + marks as for the list); pass `counts={partial || fuzzy ? null : counts}` to `FilterBar`
- [x] 2.2 `FilterBar.tsx`: `counts` prop; `optionRender` on the genre / status / language / network Selects (`<name> · formatCount(n)`, 0 = `Text type="secondary"`, never disabled); labels unchanged for chips
- [x] 2.3 Phone drawer: confirm the same Selects show counts (no separate path)

## 3. Tests

- [x] 3.1 `FilterBar` jsdom test (or the existing one): options show counts; 0 option dimmed and selectable; no counts when `counts` is null
- [x] 3.2 e2e `shows.spec.ts` on `TEST_CSV`: open the genre filter, read one option's count, pick a status that changes it

## 4. Docs & ship

- [x] 4.1 Verify (targeted): `showFilters.test.ts`, the FilterBar / ShowsPage tests, e2e `shows.spec`; `npm run lint`, `tsc -b`, `npm run format:check`
- [x] 4.2 README feature line (Shows filters), `docs/features.txt`, `CHANGELOG.md`, `docs/Claude_History.md` (helper + why counts are off when fuzzy / partial), `docs/IDEAS.md` (remove `src/components/` P1 "Counts in the filter options"; "Last updated"), `docs/BUG_BACKLOG.md` header, version bump (`package.json` → `npx -y npm@11 install`)
