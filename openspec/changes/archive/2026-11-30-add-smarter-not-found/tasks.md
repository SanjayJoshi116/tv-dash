## 1. Matching

- [x] 1.1 `src/utils/fuzzy.ts`: `normalizeForMatch`, `similarity`, `bestShowMatches`, `closestPath`
- [x] 1.2 `fuzzy.test.ts`: `breaking-bad` → Breaking Bad first; diacritics (`pokemon` → Pokémon); `%E0%A4%A` malformed decode; weak match below threshold excluded; ties by recency; `/stat` → `/stats`, `/show` → `/shows`, `/wp-admin` → `null`, never `/`

## 2. Screens

- [x] 2.1 Shared `SearchShowsForm` (`id="notfound-search"`, `name="q"`)
- [x] 2.2 `NotFoundPage.tsx`: suggestion + search
- [x] 2.3 `ShowDetailPage.tsx` not-found block: name suggestions (non-numeric id), Shows link (numeric), pre-filled search

## 3. Tests

- [x] 3.1 e2e (`titles` / new `not-found.spec.ts`): `/stat` suggestion link; `/wp-admin` none; `/shows/<slug of a TEST_CSV show>` → first suggestion opens it; `/shows/999999` → Shows link; search submit → Shows with `q`; `/shows/%3Cb%3Ex%3C%2Fb%3E` renders literal text (no `<b>` element); titles unchanged

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`, `npm run e2e:subpath` (suggestion link under `/sub/`)
- [x] 4.2 `CLAUDE.md` (Routing / not-found; form fields; Tests), `IDEAS.md` (→ Completed), `CHANGELOG.md`, `features.txt`, version bump
