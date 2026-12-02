// Statistics chart ids in page order — no Recharts import, so the Dashboard (Explore card) can
// state the count without pulling the chart chunk. chartTable.tsx's CHARTS follows this list
// (chartTable.test.ts pins it).
export const CHART_IDS = [
  'genres',
  'status',
  'languages',
  'ageRatings',
  'firstAirYear',
  'topWatchTime',
  'seasonsDepth',
  'decadeWatchTime',
  'yearWatchTime',
  'ratingDistribution',
  'ratingPopularity',
  'myRating',
  'disagreement',
  'genreCompletion',
  'networks',
  'people',
] as const
export type ChartId = (typeof CHART_IDS)[number]
export const CHART_COUNT = CHART_IDS.length
