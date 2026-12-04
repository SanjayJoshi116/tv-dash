import { describe, expect, it } from 'vitest'
import { makeSeries } from './series.fixture'
import { parseSeriesCsv } from './parseSeriesCsv'
import {
  PERSONAL_EXPORT_COLUMNS,
  exportFileName,
  safeCell,
  statsExport,
  toSeriesCsv,
} from './exportData'
import { parsePersonal } from './personal'
import { DEFAULT_FILTERS } from './showFilters'

describe('safeCell', () => {
  it.each(['=1+1', '+1', '-1', '@SUM(A1)', '\tx', '\rx', '=HYPERLINK("http://x")'])(
    '%j gets an apostrophe',
    (s) => {
      expect(safeCell(s)).toBe(`'${s}`)
    }
  )

  it.each(['Breaking Bad', "'quoted", '', ' =x', '1-2'])('%j unchanged', (s) => {
    expect(safeCell(s)).toBe(s)
  })
})

describe('toSeriesCsv', () => {
  it('BOM, the header row, CRLF rows', () => {
    const out = toSeriesCsv([makeSeries()])
    expect(out.startsWith('\uFEFFTV ID,Name,Language,')).toBe(true)
    expect(out.split('\r\n')).toHaveLength(2)
  })

  it('unknowns are empty cells, lists joined ", ", numbers plain', () => {
    const out = toSeriesCsv([
      makeSeries({
        language: null,
        seasons: null,
        voteAverage: null,
        ageRating: null,
        genres: ['Drama', 'Crime'],
        seasonsWatched: [1, 3],
        popularity: 1234.5,
      }),
    ])
    const [, line] = out.split('\r\n')
    expect(line).toContain('"Drama, Crime"')
    expect(line).toContain('"1, 3"')
    expect(line).toContain(',1234.5,')
    expect(line).not.toContain('null')
  })

  it('a formula-like name is guarded in the file', () => {
    const out = toSeriesCsv([makeSeries({ name: '=HYPERLINK("http://x")' })])
    expect(out).toContain(`"'=HYPERLINK(""http://x"")"`)
  })

  // Round trips in general: exportData.property.test.ts (v0.4.126). The documented lossy case stays
  // here, since the property's generator excludes it
  it("a text that already starts with ' + a formula character loses that apostrophe on re-import", () => {
    const rows = [makeSeries({ tvId: 1, name: "'=not a formula", tagline: "'quoted stays" })]
    const [back] = parseSeriesCsv(toSeriesCsv(rows)).rows
    expect(back!.name).toBe('=not a formula')
    expect(back!.tagline).toBe("'quoted stays")
  })

  it('no rows → just the header', () => {
    expect(toSeriesCsv([]).replace('﻿', '').split('\r\n')).toHaveLength(1)
    expect(parseSeriesCsv(toSeriesCsv([])).rows).toEqual([])
  })
})

describe('statsExport', () => {
  const data = [
    makeSeries({ tvId: 1, genres: ['Crime'], voteAverage: 8, totalRuntimeWatched: 120 }),
    makeSeries({ tvId: 2, genres: ['Crime', 'Drama'], voteAverage: 6, totalRuntimeWatched: 60 }),
  ]

  it('date, scope, summary and every chart', () => {
    const scope = {
      genres: ['Crime'],
      genreMode: DEFAULT_FILTERS.genreMode,
      statuses: DEFAULT_FILTERS.statuses,
      progress: DEFAULT_FILTERS.progress,
      years: null,
    }
    const out = statsExport(data, scope, new Date('2026-11-25T10:00:00Z'))
    expect(out.exportedAt).toBe('2026-11-25T10:00:00.000Z')
    expect(out.scope).toEqual(scope)
    expect(out.summary).toEqual({ shows: 2, hours: 3, episodes: 20, avgRating: 7, completion: 100 })
    expect(Object.keys(out.charts)).toEqual([
      'genres',
      'statuses',
      'languages',
      'ageRatings',
      'showsByFirstAirYear',
      'topByWatchTime',
      'seasonsWatchedDepth',
      'watchTimeByDecade',
      'watchTimeByYear',
      'ratingBuckets',
      'ratingVsPopularity',
      'completionByGenre',
      'networks',
      'actors',
      'creators',
    ])
    expect(out.charts.topByWatchTime).toEqual([
      { tvId: 1, name: 'Test Show', minutes: 120 },
      { tvId: 2, name: 'Test Show', minutes: 60 },
    ])
    // Serializable as is
    expect(JSON.parse(JSON.stringify(out))).toEqual(out)
  })

  it('chart rows keep their field names (Bucket key / value mapped back)', () => {
    const rich = [
      makeSeries({
        tvId: 1,
        genres: ['Crime'],
        status: 'Ended',
        language: 'en',
        ageRating: 'TV-MA',
        networks: ['HBO'],
        actors: ['Ann'],
        creators: ['Bo'],
        firstAirYear: 1999,
        voteAverage: 8,
        totalRuntimeWatched: 120,
        seasonsWatched: [1],
      }),
    ]
    const keysOf = (rows: unknown) => Object.keys((rows as Record<string, unknown>[])[0] ?? {})
    const { charts } = statsExport(rich, null)
    expect(keysOf(charts.genres)).toEqual(['name', 'value'])
    expect(keysOf(charts.statuses)).toEqual(['name', 'value'])
    expect(keysOf(charts.languages)).toEqual(['name', 'value', 'code'])
    expect(keysOf(charts.ageRatings)).toEqual(['name', 'value'])
    expect(keysOf(charts.showsByFirstAirYear)).toEqual(['year', 'count'])
    expect(keysOf(charts.seasonsWatchedDepth)).toEqual(['depth', 'count'])
    expect(keysOf(charts.watchTimeByDecade)).toEqual(['decade', 'hours', 'from', 'to'])
    expect(keysOf(charts.watchTimeByYear)).toEqual(['year', 'hours'])
    expect(keysOf(charts.ratingBuckets)).toEqual(['range', 'count', 'min', 'max'])
    expect(keysOf(charts.completionByGenre)).toEqual(['genre', 'pct'])
    expect(keysOf(charts.networks)).toEqual(['name', 'value'])
    expect(keysOf(charts.actors)).toEqual(['name', 'count'])
    expect(keysOf(charts.creators)).toEqual(['name', 'count'])
    expect(charts.watchTimeByDecade).toEqual([{ decade: '1990s', hours: 2, from: 1990, to: 1999 }])
  })

  it('whole library → scope null; empty data still exports', () => {
    expect(statsExport(data, null).scope).toBeNull()
    expect(statsExport([], null).summary).toMatchObject({ shows: 0, avgRating: null })
  })
})

describe('exportFileName', () => {
  it('kind + local date, zero-padded', () => {
    expect(exportFileName('shows', new Date(2026, 10, 25))).toBe('tv-shows-2026-11-25.csv')
    expect(exportFileName('stats', new Date(2026, 0, 5, 23, 59))).toBe('tv-stats-2026-01-05.json')
  })
})

describe('toSeriesCsv with personal columns', () => {
  const rows = [makeSeries({ tvId: 1, name: 'A' }), makeSeries({ tvId: 2, name: 'B' })]
  const personal = parsePersonal({
    '1': { favorite: true, myRating: 8, notes: '=SUM(A1)', updatedAt: 1 },
  })

  it('adds Favorite / My Rating / Dropped / Notes after the standard columns; notes guarded', () => {
    const text = toSeriesCsv(rows, personal)
    const lines = text.replace(/^\uFEFF/, '').split('\r\n')
    expect(lines[0]!.endsWith(PERSONAL_EXPORT_COLUMNS.join(','))).toBe(true)
    expect(lines[1]!.endsWith(",yes,8,,'=SUM(A1)")).toBe(true)
    expect(lines[2]!.endsWith(',,,,')).toBe(true)
  })

  // Re-import with personal columns: exportData.property.test.ts
  it('no personal → unchanged output', () => {
    expect(toSeriesCsv(rows, undefined)).toBe(toSeriesCsv(rows))
  })

  it('file name for the notes export', () => {
    expect(exportFileName('shows-notes', new Date(2026, 11, 1))).toBe(
      'tv-shows-notes-2026-12-01.csv'
    )
  })
})
