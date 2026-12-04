import type { TvData, TvId } from '../types/series'
import type { PersonalData } from '../types/personal'
import { showName } from './derive'
import { displayedRating } from './format'
import { personalEntry } from './personal'

export interface RatingPoint {
  // TMDB rating as displayed (one decimal), the user's own (1–10)
  x: number
  y: number
  name: string
  tvId: TvId
}

export interface Disagreement {
  tvId: TvId
  name: string
  tmdb: number
  mine: number
  // |mine − displayed TMDB rating|, one decimal
  gap: number
}

export interface PersonalRatingRows {
  points: RatingPoint[]
  disagreements: Disagreement[]
}

export const DISAGREEMENT_LIMIT = 5

// Statistics "Your rating vs TMDB" + "Where you disagree most": shows with both ratings, in CSV
// order; the biggest gaps first (a gap of 0 is left out) (ties → the later CSV row, i.e. more recently watched).
export function personalRatingRows(data: TvData, personal: PersonalData): PersonalRatingRows {
  const both = data.flatMap((s) => {
    const mine = personalEntry(personal, s.tvId)?.myRating
    return mine != null && s.voteAverage != null
      ? [{ s, mine, tmdb: displayedRating(s.voteAverage) }]
      : []
  })
  const points = both.map(({ s, mine, tmdb }) => ({
    x: tmdb,
    y: mine,
    name: showName(s),
    tvId: s.tvId,
  }))
  const disagreements = both
    .map(({ s, mine, tmdb }, i) => ({
      i,
      d: {
        tvId: s.tvId,
        name: showName(s),
        tmdb,
        mine,
        gap: Math.round(Math.abs(mine - tmdb) * 10) / 10,
      },
    }))
    // Equal ratings aren't a disagreement
    .filter((x) => x.d.gap > 0)
    .sort((a, b) => b.d.gap - a.d.gap || b.i - a.i)
    .slice(0, DISAGREEMENT_LIMIT)
    .map((x) => x.d)
  return { points, disagreements }
}
