// The real demo sets, parsed (v0.4.223): the public library loads with no warnings and covers every
// status / progress state; the dev edge set gives exactly its intended skip and notices.
// Expectations come from the tables, so a new status or reason fails here until the demo covers it.
import { describe, it, expect } from 'vitest'
import { DEMO_CSV, DEMO_EDGE_CSV } from './demoCsv'
import { parseSeriesCsv, WARNING_REASONS, warningLevel } from '../utils/parseSeriesCsv'
import { progressOf } from '../utils/progress'
import { KNOWN_STATUSES } from '../types/series'
import { isUnairedStatus } from '../constants/colors'
import { EXPLORED_GENRE_MIN_SHOWS, exploredGenres } from '../utils/milestones'
import { DEMO_TODAY, FINISHED_GENRES } from './demoLibrary'

const NOTICE_REASONS = WARNING_REASONS.filter((r) => warningLevel(r) === 'notice')
const PROGRESS_STATES = ['notStarted', 'inProgress', 'completed'] as const
// Parsed once, shared by both sets' cases
const clean = parseSeriesCsv(DEMO_CSV)

describe('DEMO_CSV (the public library)', () => {
  const { rows, warnings } = clean

  it('loads with no warnings', () => {
    expect(warnings).toEqual([])
    expect(rows.length).toBeGreaterThan(0)
  })

  it('has a show of every known status', () => {
    const statuses = new Set(rows.map((s) => s.status))
    for (const status of KNOWN_STATUSES) expect(statuses).toContain(status)
  })

  it('has a show in every progress state', () => {
    const states = new Set(rows.map(progressOf))
    for (const state of PROGRESS_STATES) expect(states).toContain(state)
  })

  it('Last Watched and Partial Season are each known on one row and unknown on another', () => {
    for (const field of ['lastWatched', 'partialSeason'] as const) {
      expect(rows.some((s) => s[field] != null)).toBe(true)
      expect(rows.some((s) => s[field] == null)).toBe(true)
    }
  })

  it('every FINISHED_GENRES genre is explored (enough shows, all completed)', () => {
    for (const genre of FINISHED_GENRES) {
      const shows = rows.filter((s) => s.genres.includes(genre))
      expect(shows.length, genre).toBeGreaterThanOrEqual(EXPLORED_GENRE_MIN_SHOWS)
      expect(
        shows.filter((s) => progressOf(s) !== 'completed').map((s) => s.name),
        genre
      ).toEqual([])
    }
    expect(exploredGenres(rows)).toBeGreaterThanOrEqual(FINISHED_GENRES.size)
  })

  it('the most recent rows are watched and dated', () => {
    for (const s of rows.slice(-20)) {
      expect(progressOf(s), s.name).not.toBe('notStarted')
      expect(s.lastWatched, s.name).not.toBeNull()
    }
  })

  it('dates agree with each other, DEMO_TODAY and Last Watched; unaired shows premiere later', () => {
    for (const s of rows) {
      if (isUnairedStatus(s.status)) {
        expect(s.lastEpisodeAirDate, s.name).toBeNull()
        if (s.firstAirDate != null) expect(s.firstAirDate > DEMO_TODAY, s.name).toBe(true)
        continue
      }
      if (s.firstAirDate == null || s.lastEpisodeAirDate == null) continue
      expect(s.lastEpisodeAirDate >= s.firstAirDate, s.name).toBe(true)
      expect(s.firstAirDate <= DEMO_TODAY, s.name).toBe(true)
      expect(s.lastEpisodeAirDate <= DEMO_TODAY, s.name).toBe(true)
      if (s.lastWatched == null) continue
      expect(s.firstAirDate <= s.lastWatched, s.name).toBe(true)
      if (progressOf(s) === 'completed')
        expect(s.lastEpisodeAirDate <= s.lastWatched, s.name).toBe(true)
    }
  })
})

describe('DEMO_EDGE_CSV (dev ?data=demo-edge)', () => {
  const { rows, warnings } = parseSeriesCsv(DEMO_EDGE_CSV)

  it('one field-count skip and every notice reason exactly once', () => {
    const skips = warnings.filter((w) => warningLevel(w.reason) === 'skipped')
    expect(skips.map((w) => w.reason)).toEqual(['field-count'])
    const notices = warnings.filter((w) => warningLevel(w.reason) === 'notice').map((w) => w.reason)
    expect([...notices].sort()).toEqual([...NOTICE_REASONS].sort())
  })

  it('keeps every clean row', () => {
    const ids = new Set(rows.map((s) => s.tvId))
    for (const s of clean.rows) expect(ids).toContain(s.tvId)
  })
})
