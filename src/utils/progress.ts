import type { TvSeries } from '../types/series'
import type { Progress } from '../types/filters'

// Per-show progress definitions (pure, import-free apart from types) — the one place they live.
// getTvIndex(data).view(show) computes them once per data array; code with a show but no index
// calls these directly (same definitions).

// The one progress definition (Shows filter + Dashboard Continue Watching / Not Started):
// nothing (or a negative, hand-edited count) watched → notStarted; watched ≥ total (and something
// watched) → completed — so a row with totalEpisodes 0 and some watched is completed, never in
// progress; else inProgress, which therefore always has 0 < watched < total
export function progressOf(s: TvSeries): Exclude<Progress, 'all'> {
  if (s.episodesWatched <= 0) return 'notStarted'
  if (s.episodesWatched >= s.totalEpisodes && s.episodesWatched > 0) return 'completed'
  return 'inProgress'
}

// Share of episodes watched, clamped to [0, 1]. Unknown total (0): 1 when something is watched
// (progressOf calls that completed, so the bar agrees with the Completed pill), else null
export function progressShare(s: TvSeries): number | null {
  if (s.totalEpisodes > 0) return Math.min(1, Math.max(0, s.episodesWatched / s.totalEpisodes))
  return s.episodesWatched > 0 ? 1 : null
}

// A progressShare as a whole percent for display; unknown total → 0
export const progressPercent = (share: number | null): number => Math.round((share ?? 0) * 100)

// Unwatched episodes, never below zero (over-watched rows → 0) or above the total (a negative,
// hand-edited watched count reads as 0)
export function episodesLeft(s: TvSeries): number {
  return Math.max(0, s.totalEpisodes - Math.max(0, s.episodesWatched))
}

// Remaining watch time in minutes; null when the episode runtime is unknown
export function minutesLeft(s: TvSeries): number | null {
  return s.episodeRuntime == null ? null : episodesLeft(s) * s.episodeRuntime
}

// The last episode aired after the user last watched (a finished show re-opened by Refresh All
// raising its Total Episodes). Both dates known; ISO dates compare as strings; the same day is not
// new (it may have been watched that day). Continue Watching's "New episodes" tag + header count
export function hasNewEpisodes(s: TvSeries): boolean {
  return (
    s.lastWatched != null && s.lastEpisodeAirDate != null && s.lastEpisodeAirDate > s.lastWatched
  )
}
