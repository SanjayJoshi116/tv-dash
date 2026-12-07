// The seeded demo library (v0.4.224): deterministic, of realistic size and spread, dated recent rows.
// Properties, not values: tuning a weight in demoLibrary.ts must not break this.
import { describe, it, expect } from 'vitest'
import { DEMO_COUNT, DEMO_SEED, FAMOUS_TITLES, generateDemoShows } from './demoLibrary'
import { toCsvRow } from './csvRecord'
import { parseSeriesCsv } from '../utils/parseSeriesCsv'
import { csv } from '../utils/parseSeriesCsv.fixture'
import { hasNewEpisodes, progressOf } from '../utils/progress'

describe('generateDemoShows', () => {
  const records = generateDemoShows(DEMO_SEED, DEMO_COUNT)
  const { rows, warnings } = parseSeriesCsv(csv(...records.map(toCsvRow)))

  it('the same seed gives the same library', () => {
    expect(generateDemoShows(DEMO_SEED, DEMO_COUNT)).toEqual(records)
  })

  it('at least 120 rows, all kept, no notice', () => {
    expect(warnings).toEqual([])
    expect(rows.length).toBeGreaterThanOrEqual(120)
  })

  it('unique TV IDs and names, none of them a famous title', () => {
    expect(new Set(rows.map((s) => s.tvId)).size).toBe(rows.length)
    expect(new Set(rows.map((s) => s.name)).size).toBe(rows.length)
    for (const s of rows) expect(FAMOUS_TITLES.has(s.name)).toBe(false)
  })

  it('spread: genres, decades, networks, languages, ratings', () => {
    expect(new Set(rows.flatMap((s) => s.genres)).size).toBeGreaterThanOrEqual(8)
    const decades = new Set(
      rows.flatMap((s) => (s.firstAirYear != null ? [Math.floor(s.firstAirYear / 10)] : []))
    )
    expect(decades.size).toBeGreaterThanOrEqual(4)
    expect(new Set(rows.flatMap((s) => s.networks)).size).toBeGreaterThanOrEqual(5)
    expect(new Set(rows.map((s) => s.language)).size).toBeGreaterThanOrEqual(3)
    const ratings = rows.flatMap((s) => (s.voteAverage != null ? [s.voteAverage] : []))
    const mean = ratings.reduce((a, b) => a + b, 0) / ratings.length
    const sd = Math.sqrt(ratings.reduce((a, r) => a + (r - mean) ** 2, 0) / ratings.length)
    expect(sd).toBeGreaterThanOrEqual(0.4)
  })

  it('at least 8 shows in progress', () => {
    expect(rows.filter((s) => progressOf(s) === 'inProgress').length).toBeGreaterThanOrEqual(8)
  })

  it('at least one in-progress show has new episodes (Continue Watching tag), still running', () => {
    const fresh = rows.filter((s) => progressOf(s) === 'inProgress' && hasNewEpisodes(s))
    expect(fresh.length).toBeGreaterThanOrEqual(1)
    expect(fresh.some((s) => s.status === 'Returning Series')).toBe(true)
  })

  it('Last Watched known on ≥ 20 rows, non-decreasing in row order where known', () => {
    const dates = rows.flatMap((s) => (s.lastWatched != null ? [s.lastWatched] : []))
    expect(dates.length).toBeGreaterThanOrEqual(20)
    expect([...dates].sort()).toEqual(dates)
  })
})
