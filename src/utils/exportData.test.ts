import { describe, expect, it } from 'vitest'
import type { TvSeries } from '../types/series'
import { makeSeries } from './series.fixture'
import { parseSeriesCsv } from './parseSeriesCsv'
import { VALID_CSV } from './parseSeriesCsv.fixture'
import { exportFileName, safeCell, statsExport, toSeriesCsv } from './exportData'
import { DEFAULT_FILTERS } from './showFilters'

const roundTrip = (rows: TvSeries[]) => parseSeriesCsv(toSeriesCsv(rows))

describe('safeCell', () => {
  it.each(['=1+1', '+1', '-1', '@SUM(A1)', '\tx', '\rx', '=HYPERLINK("http://x")'])('%j gets an apostrophe', s => {
    expect(safeCell(s)).toBe(`'${s}`)
  })

  it.each(['Breaking Bad', "'quoted", '', ' =x', '1-2'])('%j unchanged', s => {
    expect(safeCell(s)).toBe(s)
  })
})

describe('toSeriesCsv', () => {
  it('BOM, the header row, CRLF rows', () => {
    const out = toSeriesCsv([makeSeries()])
    expect(out.startsWith('﻿TV ID,Name,Language,')).toBe(true)
    expect(out.split('\r\n')).toHaveLength(2)
  })

  it('unknowns are empty cells, lists joined ", ", numbers plain', () => {
    const out = toSeriesCsv([makeSeries({
      language: null, seasons: null, voteAverage: null, ageRating: null,
      genres: ['Drama', 'Crime'], seasonsWatched: [1, 3], popularity: 1234.5,
    })])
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

  it('round trip: parsing the export gives the same shows', () => {
    const rows = [
      makeSeries({ tvId: 1 }),
      // Unknowns everywhere
      makeSeries({
        tvId: 2, name: '', language: null, seasons: null, episodeRuntime: null, firstAirYear: null, voteAverage: null,
        ageRating: null, genres: [], creators: [], networks: [], actors: [], keywords: [], seasonsWatched: [],
        totalEpisodes: 0, episodesWatched: 0, totalRuntimeWatched: 0, popularity: 0, voteCount: 0,
      }),
      // Commas, quotes, newlines, unicode
      makeSeries({
        tvId: 3, name: 'Law & Order: "SVU", Part 2', overview: 'Line one,\nline "two"\r\nline three', tagline: 'Ça va',
        genres: ['Sci-Fi & Fantasy', 'Drama'], keywords: ['a, b'.replace(', ', ' '), 'javascript:alert(1)'],
      }),
      // Formula-like text in every text kind
      makeSeries({
        tvId: 4, name: '=HYPERLINK("http://x")', status: '+Returning', ageRating: '-TV', overview: '@cmd',
        genres: ['=Drama', 'Crime'], posterUrl: '\thttps://x',
      }),
    ]
    const { rows: back, warnings } = roundTrip(rows)
    expect(warnings).toEqual([])
    expect(back).toEqual(rows)
  })

  it('round trip of the parsed fixture CSV', () => {
    const { rows } = parseSeriesCsv(VALID_CSV)
    expect(roundTrip(rows).rows).toEqual(rows)
  })

  it('no rows → just the header', () => {
    expect(toSeriesCsv([]).replace('﻿', '').split('\r\n')).toHaveLength(1)
    expect(roundTrip([]).rows).toEqual([])
  })
})

describe('statsExport', () => {
  const data = [
    makeSeries({ tvId: 1, genres: ['Crime'], voteAverage: 8, totalRuntimeWatched: 120 }),
    makeSeries({ tvId: 2, genres: ['Crime', 'Drama'], voteAverage: 6, totalRuntimeWatched: 60 }),
  ]

  it('date, scope, summary and every chart', () => {
    const scope = { genres: ['Crime'], genreMode: DEFAULT_FILTERS.genreMode, status: DEFAULT_FILTERS.status, progress: DEFAULT_FILTERS.progress, years: null }
    const out = statsExport(data, scope, new Date('2026-11-25T10:00:00Z'))
    expect(out.exportedAt).toBe('2026-11-25T10:00:00.000Z')
    expect(out.scope).toEqual(scope)
    expect(out.summary).toEqual({ shows: 2, hours: 3, episodes: 20, avgRating: 7, completion: 100 })
    expect(Object.keys(out.charts)).toEqual([
      'genres', 'statuses', 'languages', 'ageRatings', 'showsByFirstAirYear', 'topByWatchTime', 'seasonsWatchedDepth',
      'watchTimeByDecade', 'watchTimeByYear', 'ratingBuckets', 'ratingVsPopularity', 'completionByGenre', 'networks',
      'actors', 'creators',
    ])
    expect(out.charts.topByWatchTime).toEqual([{ tvId: 1, name: 'Test Show', minutes: 120 }, { tvId: 2, name: 'Test Show', minutes: 60 }])
    // Serializable as is
    expect(JSON.parse(JSON.stringify(out))).toEqual(out)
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
