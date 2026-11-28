## 1. Ranking

- [x] 1.1 `derive.ts`: `SIMILARITY_WEIGHTS`, `similarShows(target, data, n)`
- [x] 1.2 `derive.test.ts`: excludes target; excludes zero overlap; creator bonus beats genre-only; keywords-less show still matches on genres; tie → rating (null last) → recency; limit `n`; inherited-key strings (`constructor`) as genre / keyword don't crash or match

## 2. UI

- [x] 2.1 `ShowDetailPage.tsx`: "More like this" card (memoized), `PosterThumb`, name, rating; clickable via `showLinkProps` (or `activateOnKey` + `prefetchShowDetail`); hidden when empty

## 3. Tests

- [x] 3.1 e2e (`show-detail`): suggestions present for a `TEST_CSV` show with known overlaps, expected first item; none for an isolated row; Enter on a suggestion → its detail, same DOM node marker, scrolled top; poster fallback in a suggestion

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`; browser check with the real CSV that the top suggestions look sensible
- [x] 4.2 `CLAUDE.md` (derive / Tests / Poster fallback list), `IDEAS.md` (→ Completed), `CHANGELOG.md`, `features.txt`, README if user-facing, version bump
