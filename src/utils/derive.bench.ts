// `npm run bench` (v0.4.118) — the Dashboard / StatsBar / Statistics derive set per library size.
// Every iteration uses a fresh copy of the rows: summarize / getTvIndex cache per array, and a first
// render (a new data array) is the case that costs. Not part of `npm test` or CI.
import { bench, describe } from 'vitest'
import type { TvData } from '../types/series'
import { parseSeriesCsv } from './parseSeriesCsv'
import { rowsCsv } from './parseWorker.fixture'
import { summarize } from './summary'
import { getTvIndex } from './tvIndex'
import { chartRows } from '../components/charts/chartRows'
import {
  avgEpisodeRuntime,
  avgRating,
  completionRate,
  genreDistribution,
  maxBy,
  networkDistribution,
  ratingBuckets,
  recentFirst,
  statusDistribution,
  topByWatchTime,
  topGenreByWatchTime,
  totalEpisodesWatched,
  totalHoursWatched,
  totalMinutesWatched,
  totalYearsWatched,
  uniqueGenres,
} from './derive'

// What DashboardPage + StatsBar compute on a new data array
function dashboardSet(data: TvData) {
  return [
    totalHoursWatched(data),
    totalMinutesWatched(data),
    totalYearsWatched(data),
    totalEpisodesWatched(data),
    completionRate(data),
    avgRating(data),
    avgEpisodeRuntime(data),
    genreDistribution(data),
    statusDistribution(data),
    networkDistribution(data),
    ratingBuckets(data),
    topByWatchTime(data),
    topGenreByWatchTime(data),
    uniqueGenres(data),
    recentFirst(data),
    maxBy(data, (s) => s.voteAverage),
  ]
}

for (const n of [1_000, 10_000, 50_000]) {
  const { rows } = parseSeriesCsv(rowsCsv(n))
  describe(`derive — ${n.toLocaleString('en-US')} rows`, () => {
    bench('summarize', () => {
      summarize(rows.slice())
    })
    bench('Dashboard + StatsBar set', () => {
      dashboardSet(rows.slice())
    })
    bench('Statistics chartRows', () => {
      chartRows(rows.slice())
    })
    // v0.4.128: the Shows search index (first search on a new array)
    bench('search index build', () => {
      void getTvIndex(rows.slice()).search
    })
  })
}
