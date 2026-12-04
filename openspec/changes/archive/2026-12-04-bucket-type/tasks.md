## 1. Type and helpers

- [x] 1.1 `Bucket<K, X>` in `types/series.ts`; `BUCKET_KEYS`
- [x] 1.2 `derive.ts` distributions return `Bucket`s (`genreDistribution`, `statusDistribution`, `networkDistribution`, `languageDistribution`, `ageRatingDistribution`, `ratingBuckets`, `showsByYear`, `watchTimeByDecade`, `watchTimeByYear`, `completionByGenre`, `seasonsWatchedDepth`, `topActors`, `topCreators`, `sumBy`); tests
- [x] 1.3 Remove `NameValue` / `NameCount` once unused

## 2. Charts

- [x] 2.1 `chartRows.ts`, `CHARTS` (`bucketTable`), `AnimatedPie`, chart cards, `SidebarTabs`, `StatsBar`, `insights.ts`
- [x] 2.2 Stats export keeps its headers (test)

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`; targeted e2e (statistics, chart table / expand, dashboard sidebar)
- [x] 3.2 `CLAUDE.md` Shared helpers (distributions return `Bucket`), `Claude_History.md`, `IDEAS.md` (remove Types P3 "Unified bucket type"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.158 (`package.json` → `npx -y npm@10 install`)
