import type { TvSeries } from '../../types/series'
import {
  ageRatingDistribution,
  completionByGenre,
  genreDistribution,
  languageDistribution,
  networkDistribution,
  ratingBuckets,
  seasonsWatchedDepth,
  showsByYear,
  statusDistribution,
  topActors,
  topByWatchTime,
  topCreators,
  watchTimeByDecade,
  watchTimeByYear,
  showName,
} from '../../utils/derive'

// Every Statistics chart's rows from one data set (pure). Rows keep full names — drill-down needs
// them; labels are truncated at the tick only. ChartsSection memoizes this on `data`, so each chart
// gets a stable array (Recharts re-lays-out and replays the animation on a new one).
export function chartRows(data: TvSeries[]) {
  return {
    genres: genreDistribution(data).slice(0, 10),
    statuses: statusDistribution(data),
    languages: languageDistribution(data),
    ageRatings: ageRatingDistribution(data),
    byYear: showsByYear(data),
    topShows: topByWatchTime(data, 10).map(s => ({ name: showName(s), mins: s.totalRuntimeWatched, tvId: s.tvId })),
    depth: seasonsWatchedDepth(data),
    decades: watchTimeByDecade(data),
    yearWatch: watchTimeByYear(data),
    ratings: ratingBuckets(data),
    scatter: data.flatMap(s =>
      s.voteAverage != null && s.popularity > 0 ? [{ x: s.voteAverage, y: s.popularity, name: showName(s), tvId: s.tvId }] : []
    ),
    genreCompletion: completionByGenre(data).map(g => ({ name: g.genre, pct: g.pct })),
    networks: networkDistribution(data, 10),
    actors: topActors(data, 10),
    creators: topCreators(data, 10),
  }
}
export type ChartRows = ReturnType<typeof chartRows>
