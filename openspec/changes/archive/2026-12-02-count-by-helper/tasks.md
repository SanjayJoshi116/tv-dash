## 1. countBy

- [x] 1.1 `derive.ts`: `countBy(data, keys, n?)` (Map, per-show dedupe, null skipped, count desc then name)
- [x] 1.2 Rewrite `genreDistribution`, `statusDistribution`, `networkDistribution`, `languageDistribution`, `ageRatingDistribution`, `topActors`, `topCreators`, `rankedValues` on it
- [x] 1.3 Convention nits: `showsByYear` `!= null`; drop dead `|| 0` in `totalEpisodesWatched`, `completionRate`, `completionByGenre`
- [x] 1.4 Tests: `countBy` ties by name, duplicate keys in one show count once, `constructor` / `__proto__` keys, `n`; existing distribution tests updated for tie order

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`; e2e `statistics`, `dashboard` (chart counts)
- [x] 2.2 `CLAUDE.md` Shared helpers (`countBy`), `Claude_History.md` (derive.ts), `IDEAS.md` (remove Utils P1 "`countBy` helper" and P2 "Convention nits"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.109
