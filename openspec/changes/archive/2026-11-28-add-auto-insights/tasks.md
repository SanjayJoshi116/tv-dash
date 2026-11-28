## 1. Logic

- [x] 1.1 `src/utils/insights.ts`: `INSIGHT_MIN`, `genreShareOfWatchTime`, `completionGap`, `ratingByProgress`, `topDecadeByWatchTime`, `buildInsights`, `Insight` union
- [x] 1.2 `insights.test.ts`: each function on fixtures; each threshold just below / at limit; gap < 15 omitted; zero watch time; empty data → `[]`

## 2. UI

- [x] 2.1 `src/components/InsightsCard.tsx` (props `insights`, exhaustive sentence switch, `FilterLink` for genre / decade)
- [x] 2.2 Dashboard section (right column) and Statistics row (scoped subset); hidden when empty

## 3. Tests

- [x] 3.1 e2e: Dashboard shows the expected genre-share sentence for `TEST_CSV`; Statistics scoped → sentence changes; genre link → filtered Shows; tiny CSV variant → no card

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 4.2 `CLAUDE.md` (insights module, Tests), `IDEAS.md` (→ Completed), `CHANGELOG.md`, `features.txt`, README, version bump
