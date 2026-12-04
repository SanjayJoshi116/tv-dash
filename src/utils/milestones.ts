import type { TvData, TvSeries } from '../types/series'
import { countBy, sumMinutesWatched, totalEpisodesWatched } from './derive'
import { summarize } from './summary'
import { countLabel } from './format'
import { getTvIndex } from './tvIndex'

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
  value: (data: TvData) => number
}

// A genre counts as explored with at least this many shows, every one of them completed
export const EXPLORED_GENRE_MIN_SHOWS = 5

// Floored: 999.9 hours is not the 1,000-hours badge
export function hoursWatchedFloor(data: TvData): number {
  return Math.max(0, Math.floor(sumMinutesWatched(data) / 60))
}

// Completed shows, from the data's index views
const completedShows = (data: TvData): TvSeries[] =>
  getTvIndex(data)
    .views.filter((v) => v.progressState === 'completed')
    .map((v) => v.show)

export function exploredGenres(data: TvData): number {
  // Shows per genre (the cached summary) vs completed shows per genre — a show counts once per genre
  const completed = new Map(
    countBy(completedShows(data), (s) => s.genres).map((r) => [r.key, r.value])
  )
  return [...summarize(data).genres].filter(
    ([g, n]) => n >= EXPLORED_GENRE_MIN_SHOWS && completed.get(g) === n
  ).length
}

export const MILESTONE_TRACKS: readonly MilestoneTrack[] = [
  {
    id: 'shows',
    label: 'Shows in library',
    unit: ['show', 'shows'],
    thresholds: [10, 25, 50, 100, 250, 500],
    value: (d) => d.length,
  },
  {
    id: 'hours',
    label: 'Hours watched',
    unit: ['hour', 'hours'],
    thresholds: [100, 250, 500, 1000, 2500, 5000],
    value: hoursWatchedFloor,
  },
  {
    id: 'completed',
    label: 'Completed shows',
    unit: ['completed', 'completed'],
    thresholds: [1, 5, 10, 25, 50, 100],
    value: (d) => completedShows(d).length,
  },
  {
    id: 'episodes',
    label: 'Episodes watched',
    unit: ['episode', 'episodes'],
    thresholds: [100, 500, 1000, 2500, 5000, 10000],
    value: (d) => Math.max(0, totalEpisodesWatched(d)),
  },
  {
    id: 'genres',
    label: 'Genres explored',
    unit: ['genre explored', 'genres explored'],
    thresholds: [1, 3, 5, 10],
    value: exploredGenres,
  },
]

export interface MilestoneProgress {
  track: MilestoneTrack
  value: number
  // Highest threshold reached (null: none yet)
  earned: number | null
  // Lowest threshold not reached (null: every one earned)
  next: number | null
}

export function milestoneProgress(data: TvData): MilestoneProgress[] {
  return MILESTONE_TRACKS.map((track) => {
    const value = track.value(data)
    const reached = track.thresholds.filter((t) => value >= t)
    return {
      track,
      value,
      earned: reached.at(-1) ?? null,
      next: track.thresholds.find((t) => value < t) ?? null,
    }
  })
}

// "1,000 hours", "1 genre explored"
export const formatMilestone = (n: number, unit: MilestoneTrack['unit']): string =>
  countLabel(n, unit)

// Whole % toward the next threshold, floored so it never reads 100 before the badge is earned
export const milestonePercent = (value: number, next: number): number =>
  Math.min(100, Math.max(0, Math.floor((value / next) * 100)))
