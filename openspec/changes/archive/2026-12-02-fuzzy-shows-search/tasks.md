## 1. Matching

- [x] 1.1 `fuzzy.ts`: `closeMatchScore(queryWords, showWords): number | null` with the length thresholds; tests (prefix, 1 / 2 edits, short words exact, every-word rule)
- [x] 1.2 `tvIndex.ts`: lazy `searchWords` per show
- [x] 1.3 `showFilters.ts`: zero exact results → fallback ranked by score then sort; result `{ shows, fuzzy }`; tests incl. other filters applied first

## 2. Page

- [x] 2.1 `ShowsPage.tsx`: notice line when `fuzzy`; live region "N close matches"; skeleton unaffected
- [x] 2.2 `ShowsPage.test.tsx` + e2e `shows`: typo → match + notice; exact query → no notice; genre + typo → empty state

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, e2e `shows`, `shows-url`
- [x] 3.2 `Claude_History.md`, `IDEAS.md` (remove Utils P3 "Fuzzy search"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.116
