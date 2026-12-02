import type { TvSeries } from '../types/series'
import { sumMinutesWatched, totalEpisodesWatched } from './derive'
import { formatCount } from './format'
import { progressOf } from './showFilters'

// Dashboard milestones: one row of tracks, each a value from the library and ascending thresholds.
// Pure and recomputed from the data — nothing is saved, so a smaller CSV shows fewer badges.

export type MilestoneTrackId = 'shows' | 'hours' | 'completed' | 'episodes' | 'genres'

export interface MilestoneTrack {
  // Also the icon key — the section maps it to an antd icon, so this module stays React-free
  id: MilestoneTrackId
  label: string
  // Unit after a number: [singular, plural] ("1 genre explored", "3 genres explored")
  unit: readonly [string, string]
  // Ascending
  thresholds: readonly number[]
  value: (data: TvSeries[]) => number
}

// A genre counts as explored with at least this many shows, every one of them completed
export const EXPLORED_GENRE_MIN_SHOWS = 5

// Floored: 999.9 hours is not the 1,000-hours badge
export function hoursWatchedFloor(data: TvSeries[]): number {
  return Math.max(0, Math.floor(sumMinutesWatched(data) / 60))
}

export function exploredGenres(data: TvSeries[]): number {
  // Count maps keyed by CSV strings: no prototype, so 'constructor' / 'toString' are plain keys.
  // parseSeriesCsv dedupes genres, so a show counts once per genre.
  const shows: Record<string, number> = Object.create(null)
  const completed: Record<string, number> = Object.create(null)
  for (const s of data) {
    const done = progressOf(s) === 'completed'
    for (const g of s.genres) {
      shows[g] = (shows[g] ?? 0) + 1
      if (done) completed[g] = (completed[g] ?? 0) + 1
    }
  }
  return Object.keys(shows).filter(g => shows[g] >= EXPLORED_GENRE_MIN_SHOWS && completed[g] === shows[g]).length
}

export const MILESTONE_TRACKS: readonly MilestoneTrack[] = [
  { id: 'shows', label: 'Shows in library', unit: ['show', 'shows'], thresholds: [10, 25, 50, 100, 250, 500], value: d => d.length },
  { id: 'hours', label: 'Hours watched', unit: ['hour', 'hours'], thresholds: [100, 250, 500, 1000, 2500, 5000], value: hoursWatchedFloor },
  {
    id: 'completed', label: 'Completed shows', unit: ['completed', 'completed'], thresholds: [1, 5, 10, 25, 50, 100],
    value: d => d.filter(s => progressOf(s) === 'completed').length,
  },
  {
    id: 'episodes', label: 'Episodes watched', unit: ['episode', 'episodes'], thresholds: [100, 500, 1000, 2500, 5000, 10000],
    value: d => Math.max(0, totalEpisodesWatched(d)),
  },
  { id: 'genres', label: 'Genres explored', unit: ['genre explored', 'genres explored'], thresholds: [1, 3, 5, 10], value: exploredGenres },
]

export interface MilestoneProgress {
  track: MilestoneTrack
  value: number
  // Highest threshold reached (null: none yet)
  earned: number | null
  // Lowest threshold not reached (null: every one earned)
  next: number | null
}

export function milestoneProgress(data: TvSeries[]): MilestoneProgress[] {
  return MILESTONE_TRACKS.map(track => {
    const value = track.value(data)
    const reached = track.thresholds.filter(t => value >= t)
    return {
      track,
      value,
      earned: reached.length ? reached[reached.length - 1] : null,
      next: track.thresholds.find(t => value < t) ?? null,
    }
  })
}

// "1,000 hours", "1 genre explored"
export const formatMilestone = (n: number, unit: MilestoneTrack['unit']): string =>
  `${formatCount(n)} ${n === 1 ? unit[0] : unit[1]}`

// Whole % toward the next threshold, floored so it never reads 100 before the badge is earned
export const milestonePercent = (value: number, next: number): number =>
  Math.min(100, Math.max(0, Math.floor((value / next) * 100)))
