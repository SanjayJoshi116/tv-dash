import { describe, it, expect } from 'vitest'
import { CHARTS, type ChartContext } from './chartTable'
import { CHART_COUNT, CHART_IDS } from './chartCount'
import { chartRows } from './chartRows'
import { tooltipProps } from './tooltipProps'
import { CHART_TABS } from '../../utils/chartTabs'
import { THEMES } from '../../themes'
import { makeSeries } from '../../utils/series.fixture'
import type { TvData } from '../../types/series'
import type { PersonalData } from '../../types/personal'
import { parsePersonal } from '../../utils/personal'
import { personalRatingRows } from '../../utils/personalStats'

const ctxFor = (data: TvData, personal: PersonalData = parsePersonal({})): ChartContext => {
  const theme = THEMES['Default Dark']
  return {
    rows: chartRows(data),
    genreColors: [],
    statusColors: [],
    theme,
    tooltip: tooltipProps(theme),
    scatterTooltip: <span />,
    personalRows: personalRatingRows(data, personal),
    myRatingTooltip: <span />,
    reducedMotion: true,
    md: true,
    chartHeight: 280,
    barHeight: 260,
    yAxisWidth: 110,
    onDrill: () => {},
  }
}

describe('chart table', () => {
  it('has 16 charts, unique ids, in CHART_IDS order', () => {
    expect(CHART_COUNT).toBe(16)
    expect(CHARTS.map((c) => c.id)).toEqual([...CHART_IDS])
    expect(new Set(CHARTS.map((c) => c.id)).size).toBe(CHARTS.length)
  })

  it('every tab has at least one chart', () => {
    for (const tab of CHART_TABS) expect(CHARTS.some((c) => c.tab === tab)).toBe(true)
  })

  it('every chart is empty for an empty library, with a message', () => {
    const ctx = ctxFor([])
    for (const c of CHARTS) {
      const r = c.render(ctx)
      expect(r.empty, c.id).toBe(true)
      expect(r.emptyText, c.id).toMatch(/^No /)
      expect(r.height).toBeGreaterThan(0)
    }
  })

  it('a show with no age rating leaves only Age Ratings (and other unknown-based charts) empty', () => {
    const ctx = ctxFor([makeSeries({ ageRating: null, genres: ['Drama'], networks: ['HBO'] })])
    const byId = Object.fromEntries(CHARTS.map((c) => [c.id, c.render(ctx)]))
    expect(byId.ageRatings!.empty).toBe(true)
    expect(byId.ageRatings!.emptyText).toBe('No age rating data')
    expect(byId.genres!.empty).toBe(false)
    expect(byId.networks!.empty).toBe(false)
    expect(byId.status!.empty).toBe(false)
  })
})

describe('chart tables', () => {
  const data = [
    makeSeries({
      tvId: 1,
      name: 'A',
      genres: ['Drama', 'Crime'],
      networks: ['HBO'],
      firstAirYear: 1999,
      voteAverage: 8.1,
      actors: ['X'],
      creators: ['Y'],
    }),
    makeSeries({
      tvId: 2,
      name: 'B',
      genres: ['Drama'],
      networks: ['Netflix'],
      firstAirYear: 2012,
      voteAverage: 6.4,
      status: 'Returning Series',
    }),
    makeSeries({
      tvId: 3,
      name: 'C',
      genres: ['Comedy'],
      networks: ['HBO'],
      firstAirYear: 2012,
      voteAverage: null,
      ageRating: 'TV-MA',
    }),
  ]
  // Own ratings for A and B (C has no TMDB rating, so it isn't compared)
  const ctx = ctxFor(
    data,
    parsePersonal({
      '1': { myRating: 4, updatedAt: 1 },
      '2': { myRating: 9, updatedAt: 1 },
      '3': { myRating: 7, updatedAt: 1 },
    })
  )
  // The chart's own rows, per id, in chart order
  const chartRowsById = {
    genres: ctx.rows.genres,
    status: ctx.rows.statuses,
    languages: ctx.rows.languages,
    ageRatings: ctx.rows.ageRatings,
    firstAirYear: ctx.rows.byYear,
    topWatchTime: ctx.rows.topShows,
    seasonsDepth: ctx.rows.depth,
    decadeWatchTime: ctx.rows.decades,
    yearWatchTime: ctx.rows.yearWatch,
    ratingDistribution: ctx.rows.ratings,
    ratingPopularity: ctx.rows.scatter,
    myRating: ctx.personalRows.points,
    disagreement: ctx.personalRows.disagreements,
    genreCompletion: ctx.rows.genreCompletion,
    networks: ctx.rows.networks,
    people: [...ctx.rows.actors, ...ctx.rows.creators],
  } satisfies Record<(typeof CHART_IDS)[number], readonly unknown[]>

  it.each(CHARTS.map((c) => [c.id, c] as const))(
    '%s: one table row per chart row, same order',
    (id, c) => {
      const t = c.table(ctx)
      const rows = chartRowsById[id] as readonly Record<string, unknown>[]
      expect(t.rows).toHaveLength(rows.length)
      expect(rows.length).toBeGreaterThan(0)
      const name = (r: Record<string, unknown>) => String(r.key ?? r.name)
      expect(t.rows.map((r) => r.label)).toEqual(rows.map(name))
    }
  )

  it('drillable charts have a target on every non-empty row; Actors / Creators / Age Ratings / Seasons none', () => {
    for (const c of CHARTS) {
      const t = c.table(ctx)
      if (['people', 'ageRatings', 'seasonsDepth'].includes(c.id)) {
        expect(
          t.rows.every((r) => r.target === null),
          c.id
        ).toBe(true)
      } else if (c.id === 'ratingDistribution') {
        for (const r of t.rows) expect(r.target === null, r.label).toBe(r.values.shows === '0')
      } else {
        expect(
          t.rows.every((r) => r.target !== null),
          c.id
        ).toBe(true)
      }
    }
  })

  it('genre table targets match the slice click (Drama → genre Drama)', () => {
    const genres = CHARTS.find((c) => c.id === 'genres')!.table(ctx)
    expect(genres.rows[0]).toMatchObject({
      label: 'Drama',
      values: { shows: '2' },
      target: { kind: 'shows', link: { genre: 'Drama' } },
    })
  })
})
