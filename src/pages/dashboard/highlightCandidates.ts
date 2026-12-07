// The Dashboard's Highlights: six candidates, three chosen per local calendar day. Plain data (no
// React): icons and detail lines live in Highlights.tsx, keyed by `id`.
import type { TvData, TvSeries } from '../../types/series'
import { isUnairedStatus } from '../../constants/colors'
import { compareAscNullsLast, maxBy } from '../../utils/derive'
import { fnv1a } from '../../utils/hash'

// Hidden Gem: well rated, by enough voters to trust it
const HIDDEN_GEM_MIN_RATING = 8
const HIDDEN_GEM_MIN_VOTES = 50

const HIGHLIGHTS_SHOWN = 3

// Minutes of the whole show (Longest ranks by it, its card shows it); unknown without a runtime or
// an episode total (0 = unknown)
export const totalRuntime = (s: TvSeries): number | null =>
  s.totalEpisodes > 0 && s.episodeRuntime != null ? s.totalEpisodes * s.episodeRuntime : null

// Ties: the first show in row order (maxBy keeps the first)
export const HIGHLIGHT_CANDIDATES = [
  {
    id: 'mostWatched',
    label: 'Most Watched',
    pick: (data: TvData) =>
      maxBy(data, (s) => (s.totalRuntimeWatched > 0 ? s.totalRuntimeWatched : null)),
  },
  { id: 'topRated', label: 'Top Rated', pick: (data: TvData) => maxBy(data, (s) => s.voteAverage) },
  {
    id: 'newest',
    label: 'Newest Release',
    // A Planned / Pilot show hasn't been released
    pick: (data: TvData) => maxBy(data, (s) => (isUnairedStatus(s.status) ? null : s.firstAirYear)),
  },
  {
    id: 'longest',
    label: 'Longest',
    pick: (data: TvData) => maxBy(data, totalRuntime),
  },
  {
    id: 'mostEpisodes',
    label: 'Most Episodes',
    pick: (data: TvData) => maxBy(data, (s) => (s.totalEpisodes > 0 ? s.totalEpisodes : null)),
  },
  {
    id: 'hiddenGem',
    label: 'Hidden Gem',
    pick: (data: TvData) => {
      let best: TvSeries | undefined
      for (const s of data) {
        if (
          s.voteAverage == null ||
          s.voteAverage < HIDDEN_GEM_MIN_RATING ||
          s.voteCount < HIDDEN_GEM_MIN_VOTES
        )
          continue
        if (!best || compareAscNullsLast(s.popularity, best.popularity) < 0) best = s
      }
      return best
    },
  },
] as const satisfies readonly {
  id: string
  label: string
  pick: (data: TvData) => TvSeries | undefined
}[]

export type HighlightId = (typeof HIGHLIGHT_CANDIDATES)[number]['id']

export interface ChosenHighlight {
  id: HighlightId
  label: string
  series: TvSeries | undefined
}

// Three highlights for a local day key (YYYY-MM-DD): candidates ranked by a hash of day + id (no
// state, every candidate gets days at the top); walk the ranking taking those with a show not yet
// taken; short of three, fill in rank order with repeated shows, then with candidates that have no
// show. Returned in table order.
export function chooseHighlights(data: TvData, dayKey: string): ChosenHighlight[] {
  const all = HIGHLIGHT_CANDIDATES.map((c) => ({
    id: c.id,
    label: c.label,
    series: c.pick(data),
    rank: fnv1a(`${dayKey}|${c.id}`),
  }))
  // Stable: equal hashes keep table order
  const ranked = all.toSorted((a, b) => a.rank - b.rank)
  const chosen = new Set<(typeof all)[number]>()
  const taken = new Set<TvSeries>()
  for (const c of ranked) {
    if (chosen.size === HIGHLIGHTS_SHOWN) break
    if (c.series && !taken.has(c.series)) {
      chosen.add(c)
      taken.add(c.series)
    }
  }
  // Fill: a repeated show before a card without one
  for (const withShow of [true, false]) {
    for (const c of ranked) {
      if (chosen.size === HIGHLIGHTS_SHOWN) break
      if ((c.series !== undefined) === withShow) chosen.add(c)
    }
  }
  return all.filter((c) => chosen.has(c)).map(({ id, label, series }) => ({ id, label, series }))
}
