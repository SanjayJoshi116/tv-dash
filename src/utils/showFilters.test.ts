import { describe, it, expect } from 'vitest'
import {
  buildFilterSets,
  buildSearchIndex,
  clearFilters,
  continueWatching,
  defaultSortDir,
  effectiveSortDir,
  normalizeSortDir,
  DEFAULT_FILTERS,
  DEFAULT_PAGE_SIZE,
  activeFilterCount,
  filterAndSortShows,
  filterShows,
  isScopeActive,
  scopeFromParams,
  scopeToParams,
  filtersFromParams,
  filtersToParams,
  extraFilterCount,
  facetCounts,
  hasActiveFilters,
  searchActive,
  parseFilters,
  parsePage,
  parsePageSize,
  PAGE_SIZE_ALL,
  sanitizeFilters,
  withShowParams,
} from './showFilters'
import type { TvSeries, TvData } from '../types/series'
import { makeSeries as baseSeries } from './series.fixture'
import { progressOf } from './progress'
import { buildSuggestionIndex, suggest } from './suggestions'
import { parsePersonal } from './personal'
import type { Filters, NumericSortKey, SortKey } from '../types/filters'

// Empty name lists by default, so search / genre tests only match what they set
const makeSeries = (overrides: Parameters<typeof baseSeries>[0] = {}): TvSeries =>
  baseSeries({ genres: [], creators: [], networks: [], actors: [], ...overrides })

const filters = (f: Partial<Filters> = {}): Filters => ({
  ...DEFAULT_FILTERS,
  sortBy: 'name',
  ...f,
})
const run = (data: TvData, f: Partial<Filters>) =>
  filterAndSortShows(data, filters(f), buildSearchIndex(data)).shows
const names = (rows: TvData) => rows.map((s) => s.name)

describe('parseFilters', () => {
  it('returns the defaults for non-objects', () => {
    for (const raw of [undefined, null, 'x', 42, true])
      expect(parseFilters(raw)).toBe(DEFAULT_FILTERS)
  })

  it('dedupes genres, keeping the first occurrence order', () => {
    expect(parseFilters({ genres: ['Drama', 'Crime', 'Drama'] }).genres).toEqual(['Drama', 'Crime'])
    expect(filtersFromParams(new URLSearchParams('genre=Drama&genre=Drama'))?.genres).toEqual([
      'Drama',
    ])
  })

  it('keeps a valid saved value', () => {
    const saved = {
      search: 'bad',
      genres: ['Drama'],
      statuses: ['Ended'],
      sortBy: 'popularity',
      progress: 'completed',
    }
    expect(parseFilters(saved)).toEqual({ ...DEFAULT_FILTERS, ...saved })
  })

  it('falls back field by field', () => {
    const valid = { search: 'bad', genres: ['Drama'], statuses: ['Ended'], sortBy: 'name' }
    expect(parseFilters({ ...valid, search: 1 }).search).toBe('')
    expect(parseFilters({ ...valid, genres: 'Drama' }).genres).toEqual([])
    expect(parseFilters({ ...valid, genres: ['Drama', 3] }).genres).toEqual([])
    expect(parseFilters({ ...valid, statuses: null }).statuses).toEqual([])
    expect(parseFilters({ ...valid, statuses: ['Ended', 3] }).statuses).toEqual([])
    expect(parseFilters({ ...valid, sortBy: 'nope' }).sortBy).toBe('recentFirst')
    expect(parseFilters({ ...valid, sortBy: 'constructor' }).sortBy).toBe('recentFirst')
    // other fields untouched
    expect(parseFilters({ ...valid, sortBy: 'nope' })).toMatchObject({
      search: 'bad',
      genres: ['Drama'],
      statuses: ['Ended'],
    })
  })
})

describe('search', () => {
  const data = [
    makeSeries({ tvId: 1, name: 'Alpha' }),
    makeSeries({ tvId: 2, name: 'Beta', actors: ['Jane Actor'] }),
    makeSeries({ tvId: 3, name: 'Gamma', keywords: ['heist'] }),
    makeSeries({ tvId: 4, name: 'Delta', genres: ['Mystery'] }),
    makeSeries({ tvId: 5, name: 'Epsilon', creators: ['Sam Maker'] }),
    makeSeries({ tvId: 6, name: 'Zeta', networks: ['HBO'] }),
  ]

  it('matches name, actor, keyword, genre, creator and network', () => {
    expect(names(run(data, { search: 'alp' }))).toEqual(['Alpha'])
    expect(names(run(data, { search: 'jane' }))).toEqual(['Beta'])
    expect(names(run(data, { search: 'heist' }))).toEqual(['Gamma'])
    expect(names(run(data, { search: 'mystery' }))).toEqual(['Delta'])
    expect(names(run(data, { search: 'maker' }))).toEqual(['Epsilon'])
    expect(names(run(data, { search: 'hbo' }))).toEqual(['Zeta'])
  })

  it('is case-insensitive', () => {
    expect(names(run(data, { search: 'JANE actor' }))).toEqual(['Beta'])
  })

  it("the exact search doesn't match across two fields", () => {
    // name 'Beta' + actor 'Jane Actor' joined would be 'beta\njane actor'
    const exact = (search: string) => filterShows(data, filters({ search }), buildSearchIndex(data))
    expect(exact('betajane')).toEqual([])
    expect(exact('beta jane')).toEqual([]) // (the close-match fallback then finds Beta: see below)
    expect(run(data, { search: 'betajane' })).toEqual([])
  })

  const accented = [
    makeSeries({ tvId: 11, name: 'Pokémon' }),
    makeSeries({ tvId: 12, name: 'Cafe Society' }),
    makeSeries({ tvId: 13, name: 'Spider-Man', actors: ['Zoë Kravitz'] }),
    makeSeries({ tvId: 14, name: 'Breaking Bad' }),
  ]

  it('ignores accents both ways, punctuation and repeated spaces (like the suggestions)', () => {
    expect(names(run(accented, { search: 'pokemon' }))).toEqual(['Pokémon'])
    expect(names(run(accented, { search: 'POKÉMON' }))).toEqual(['Pokémon'])
    expect(names(run(accented, { search: 'café' }))).toEqual(['Cafe Society'])
    expect(names(run(accented, { search: 'spider man' }))).toEqual(['Spider-Man'])
    expect(names(run(accented, { search: 'zoe' }))).toEqual(['Spider-Man'])
    expect(names(run(accented, { search: '  breaking   bad ' }))).toEqual(['Breaking Bad'])
  })

  it('a query of punctuation only filters nothing, like a blank one', () => {
    expect(run(accented, { search: '-- !' })).toHaveLength(accented.length)
  })

  it('every suggestion offered for a query lists at least its show', () => {
    const index = buildSuggestionIndex(accented)
    for (const text of ['pokemon', 'cafe', 'zoe', 'spider']) {
      const { shows, actors, creators } = suggest(index, text)
      for (const pick of [...shows.map((s) => s.name), ...actors, ...creators]) {
        expect(run(accented, { search: pick }).length, `${text} → ${pick}`).toBeGreaterThan(0)
      }
    }
  })
})

describe('genre and status filters', () => {
  const data = [
    makeSeries({ tvId: 1, name: 'A', genres: ['Drama', 'Crime'], status: 'Ended' }),
    makeSeries({ tvId: 2, name: 'B', genres: ['Drama'], status: 'Returning Series' }),
    makeSeries({ tvId: 3, name: 'C', genres: ['Crime'], status: 'Ended', actors: ['Zed'] }),
  ]

  it('requires every selected genre (AND)', () => {
    expect(names(run(data, { genres: ['Drama'] }))).toEqual(['A', 'B'])
    expect(names(run(data, { genres: ['Drama', 'Crime'] }))).toEqual(['A'])
  })

  it('filters by status', () => {
    expect(names(run(data, { statuses: ['Ended'] }))).toEqual(['A', 'C'])
  })

  it('matches any of several statuses', () => {
    expect(names(run(data, { statuses: ['Returning Series', 'Ended'] }))).toEqual(['A', 'B', 'C'])
    expect(names(run(data, { statuses: ['Returning Series', 'Pilot'] }))).toEqual(['B'])
  })

  it('combines search, genres and status', () => {
    expect(names(run(data, { genres: ['Crime'], statuses: ['Ended'], search: 'zed' }))).toEqual([
      'C',
    ])
  })
})

describe('sanitizeFilters', () => {
  const data = [makeSeries({ genres: ['Drama'], status: 'Ended' })]
  const sets = buildFilterSets(data)

  it('drops genres and statuses no longer in the data, one by one', () => {
    expect(
      sanitizeFilters(filters({ genres: ['Drama', 'Gone'], statuses: ['Canceled'] }), sets)
    ).toMatchObject({
      genres: ['Drama'],
      statuses: [],
    })
    expect(sanitizeFilters(filters({ statuses: ['Ended', 'Pilot'] }), sets).statuses).toEqual([
      'Ended',
    ])
  })

  it('returns the same object when nothing is dropped', () => {
    const f = filters({ genres: ['Drama'], statuses: ['Ended'] })
    expect(sanitizeFilters(f, sets)).toBe(f)
    const none = filters()
    expect(sanitizeFilters(none, sets)).toBe(none)
  })

  it('leaves filters untouched while there is no data', () => {
    const f = filters({ genres: ['Gone'], statuses: ['Canceled'] })
    expect(sanitizeFilters(f, buildFilterSets([]))).toBe(f)
  })
})

describe('sorting', () => {
  const data = [
    makeSeries({
      tvId: 1,
      name: 'Bravo',
      voteAverage: 8,
      popularity: 10,
      firstAirYear: null,
      totalRuntimeWatched: 30,
    }),
    makeSeries({
      tvId: 2,
      name: 'alpha',
      voteAverage: null,
      popularity: 30,
      firstAirYear: 2010,
      totalRuntimeWatched: 10,
    }),
    makeSeries({
      tvId: 3,
      name: 'Charlie',
      voteAverage: 9,
      popularity: 20,
      firstAirYear: 2020,
      totalRuntimeWatched: 20,
    }),
  ]

  it('recentFirst reverses the CSV order', () => {
    expect(names(run(data, { sortBy: 'recentFirst' }))).toEqual(['Charlie', 'alpha', 'Bravo'])
  })

  it('name uses localeCompare', () => {
    expect(names(run(data, { sortBy: 'name' }))).toEqual(['alpha', 'Bravo', 'Charlie'])
  })

  it('name sorts a blank name as displayed ("Untitled show"), not first', () => {
    const withBlank = [
      ...data,
      makeSeries({ tvId: 99, name: '' }),
      makeSeries({ tvId: 98, name: 'Victor' }),
    ]
    expect(names(run(withBlank, { sortBy: 'name' }))).toEqual([
      'alpha',
      'Bravo',
      'Charlie',
      '',
      'Victor',
    ])
  })

  it.each<[NumericSortKey, string[]]>([
    ['voteAverage', ['Charlie', 'Bravo', 'alpha']],
    ['popularity', ['alpha', 'Charlie', 'Bravo']],
    ['firstAirYear', ['Charlie', 'alpha', 'Bravo']],
    ['totalRuntimeWatched', ['Bravo', 'Charlie', 'alpha']],
  ])('%s sorts descending, nulls last', (sortBy, expected) => {
    expect(names(run(data, { sortBy }))).toEqual(expected)
  })

  it('never mutates the input array', () => {
    const copy = [...data]
    for (const sortBy of ['recentFirst', 'name', 'voteAverage'] as const) run(data, { sortBy })
    run(data, { search: 'a' })
    expect(data).toEqual(copy)
    expect(data.map((s) => s.tvId)).toEqual([1, 2, 3])
  })
})

describe('sort direction', () => {
  const data = [
    makeSeries({
      tvId: 1,
      name: 'Bravo',
      voteAverage: 8,
      firstAirYear: 2000,
      episodesWatched: 5,
      totalEpisodes: 10,
    }),
    makeSeries({
      tvId: 2,
      name: 'alpha',
      voteAverage: null,
      firstAirYear: null,
      episodesWatched: 0,
      totalEpisodes: 0,
    }),
    makeSeries({
      tvId: 3,
      name: 'Charlie',
      voteAverage: 6,
      firstAirYear: 2010,
      episodesWatched: 10,
      totalEpisodes: 10,
    }),
    makeSeries({
      tvId: 4,
      name: 'Delta',
      voteAverage: 6,
      firstAirYear: 1990,
      episodesWatched: 0,
      totalEpisodes: 8,
    }),
  ]

  it.each<[SortKey, string[], string[]]>([
    ['voteAverage', ['Bravo', 'Charlie', 'Delta', 'alpha'], ['Charlie', 'Delta', 'Bravo', 'alpha']], // ties keep CSV order
    [
      'firstAirYear',
      ['Charlie', 'Bravo', 'Delta', 'alpha'],
      ['Delta', 'Bravo', 'Charlie', 'alpha'],
    ],
    ['progress', ['Charlie', 'Bravo', 'Delta', 'alpha'], ['Delta', 'Bravo', 'Charlie', 'alpha']], // total 0 → unknown, last
    [
      'episodesWatched',
      ['Charlie', 'Bravo', 'alpha', 'Delta'],
      ['alpha', 'Delta', 'Bravo', 'Charlie'],
    ],
    ['name', ['Delta', 'Charlie', 'Bravo', 'alpha'], ['alpha', 'Bravo', 'Charlie', 'Delta']],
    ['recentFirst', ['Delta', 'Charlie', 'alpha', 'Bravo'], ['Bravo', 'alpha', 'Charlie', 'Delta']],
  ])('%s: desc / asc, unknown last both ways', (sortBy, desc, asc) => {
    expect(names(run(data, { sortBy, sortDir: 'desc' }))).toEqual(desc)
    expect(names(run(data, { sortBy, sortDir: 'asc' }))).toEqual(asc)
  })

  it('null = the key default (name asc, everything else desc)', () => {
    expect(names(run(data, { sortBy: 'name', sortDir: null }))).toEqual([
      'alpha',
      'Bravo',
      'Charlie',
      'Delta',
    ])
    expect(names(run(data, { sortBy: 'recentFirst', sortDir: null }))).toEqual([
      'Delta',
      'Charlie',
      'alpha',
      'Bravo',
    ])
    expect(defaultSortDir('name')).toBe('asc')
    expect(effectiveSortDir('voteAverage', null)).toBe('desc')
    expect(normalizeSortDir('name', 'asc')).toBeNull()
    expect(normalizeSortDir('name', 'desc')).toBe('desc')
  })

  it('parseFilters: missing / unknown / default direction → null', () => {
    expect(parseFilters({ sortBy: 'name' }).sortDir).toBeNull() // older saved filters
    expect(parseFilters({ sortBy: 'name', sortDir: 'up' }).sortDir).toBeNull()
    expect(parseFilters({ sortBy: 'name', sortDir: 'asc' }).sortDir).toBeNull()
    expect(parseFilters({ sortBy: 'firstAirYear', sortDir: 'asc' }).sortDir).toBe('asc')
  })

  it('URL: dir only when not the default; unknown dropped', () => {
    const sp = (q: string) => new URLSearchParams(q)
    expect(
      filtersToParams(
        { ...DEFAULT_FILTERS, sortBy: 'firstAirYear', sortDir: 'asc' },
        1,
        DEFAULT_PAGE_SIZE
      ).toString()
    ).toBe('sort=firstAirYear&dir=asc')
    expect(filtersFromParams(sp('sort=firstAirYear&dir=asc'))).toMatchObject({
      sortBy: 'firstAirYear',
      sortDir: 'asc',
    })
    expect(filtersFromParams(sp('sort=name&dir=asc'))?.sortDir).toBeNull()
    expect(filtersFromParams(sp('dir=sideways'))).toEqual(DEFAULT_FILTERS)
  })

  it('clearFilters keeps the sort and its direction', () => {
    expect(clearFilters('firstAirYear', 'asc')).toEqual({
      ...DEFAULT_FILTERS,
      sortBy: 'firstAirYear',
      sortDir: 'asc',
    })
  })
})

describe('URL codec', () => {
  const sp = (s: string) => new URLSearchParams(s)

  it('returns null when no filter param is present', () => {
    expect(filtersFromParams(sp(''))).toBeNull()
    expect(filtersFromParams(sp('page=2&size=48&theme=dracula'))).toBeNull()
  })

  it('omits defaults', () => {
    expect(filtersToParams(DEFAULT_FILTERS, 1, DEFAULT_PAGE_SIZE).toString()).toBe('')
    expect(
      filtersToParams(
        { ...DEFAULT_FILTERS, genres: ['Drama'], sortBy: 'voteAverage' },
        1,
        DEFAULT_PAGE_SIZE
      ).toString()
    ).toBe('genre=Drama&sort=voteAverage')
  })

  it('round-trips every field, genres repeated in selection order and encoded', () => {
    const f: Filters = {
      ...DEFAULT_FILTERS,
      search: 'breaking bad',
      genres: ['Sci-Fi & Fantasy', 'Crime'],
      statuses: ['Returning Series'],
      sortBy: 'name',
      progress: 'inProgress',
    }
    const params = filtersToParams(f, 3, 48)
    expect(params.toString()).toBe(
      'q=breaking+bad&genre=Sci-Fi+%26+Fantasy&genre=Crime&status=Returning+Series&progress=inProgress&sort=name&page=3&size=48'
    )
    const back = sp(params.toString())
    expect(filtersFromParams(back)).toEqual(f)
    expect(parsePage(back.get('page'))).toBe(3)
    expect(parsePageSize(back.get('size'))).toBe(48)
  })

  it('falls back on an unknown or inherited-key sort', () => {
    expect(filtersFromParams(sp('sort=nope'))?.sortBy).toBe('recentFirst')
    expect(filtersFromParams(sp('sort=constructor'))?.sortBy).toBe('recentFirst')
    expect(filtersFromParams(sp('genre=constructor'))?.genres).toEqual(['constructor']) // dropped by sanitizeFilters once data loads
  })

  it('accepts only canonical positive integer pages', () => {
    for (const raw of [null, '', '0', '-1', '1.5', 'abc', '01', '1e2', 'constructor'])
      expect(parsePage(raw)).toBe(1)
    expect(parsePage('7')).toBe(7)
  })

  it('accepts only supported page sizes', () => {
    for (const raw of [null, '', '25', '0', '-12', '12.0', 'constructor'])
      expect(parsePageSize(raw)).toBe(DEFAULT_PAGE_SIZE)
    expect(parsePageSize('96')).toBe(96)
  })

  it('replaces only Shows params, keeping others', () => {
    const merged = withShowParams(
      sp('theme=dracula&genre=Old&page=4'),
      filtersToParams({ ...DEFAULT_FILTERS, genres: ['New'] }, 1, DEFAULT_PAGE_SIZE)
    )
    expect(merged.toString()).toBe('theme=dracula&genre=New')
  })
})

describe('progress', () => {
  const at = (episodesWatched: number, totalEpisodes: number) =>
    makeSeries({ episodesWatched, totalEpisodes })

  it('progressOf: not started / in progress / completed', () => {
    expect(progressOf(at(0, 10))).toBe('notStarted')
    expect(progressOf(at(0, 0))).toBe('notStarted')
    expect(progressOf(at(3, 10))).toBe('inProgress')
    expect(progressOf(at(10, 10))).toBe('completed')
    expect(progressOf(at(12, 10))).toBe('completed') // over-watched (TMDB count shrank)
    expect(progressOf(at(5, 0))).toBe('completed') // total unknown (0) but watched — never "in progress"
    expect(progressOf(at(-1, 0))).toBe('notStarted') // hand-edited negative count — never "in progress" (no 0 total)
    expect(progressOf(at(-1, 10))).toBe('notStarted')
  })

  it('filters by progress, combined with a genre', () => {
    const data = [
      makeSeries({ tvId: 1, name: 'A', genres: ['Drama'], episodesWatched: 10, totalEpisodes: 10 }),
      makeSeries({
        tvId: 2,
        name: 'B',
        genres: ['Comedy'],
        episodesWatched: 10,
        totalEpisodes: 10,
      }),
      makeSeries({ tvId: 3, name: 'C', genres: ['Drama'], episodesWatched: 2, totalEpisodes: 10 }),
      makeSeries({ tvId: 4, name: 'D', genres: ['Drama'], episodesWatched: 0, totalEpisodes: 10 }),
    ]
    expect(names(run(data, { progress: 'completed' }))).toEqual(['A', 'B'])
    expect(names(run(data, { progress: 'completed', genres: ['Drama'] }))).toEqual(['A'])
    expect(names(run(data, { progress: 'inProgress' }))).toEqual(['C'])
    expect(names(run(data, { progress: 'notStarted' }))).toEqual(['D'])
    expect(names(run(data, { progress: 'all' }))).toEqual(['A', 'B', 'C', 'D'])
  })

  it('parseFilters: missing (older saved filters) or unknown progress → all, other fields kept', () => {
    const old = { search: 'x', genres: ['Drama'], statuses: ['Ended'], sortBy: 'name' }
    expect(parseFilters(old)).toEqual({ ...DEFAULT_FILTERS, ...old, progress: 'all' })
    expect(parseFilters({ ...old, progress: 'halfway' }).progress).toBe('all')
    expect(parseFilters({ ...old, progress: 'constructor' }).progress).toBe('all')
  })

  it('URL: progress alone counts as a filter param; all is omitted; unknown → all', () => {
    const sp = (q: string) => new URLSearchParams(q)
    expect(filtersFromParams(sp('progress=notStarted'))).toEqual({
      ...DEFAULT_FILTERS,
      progress: 'notStarted',
    })
    expect(filtersFromParams(sp('progress=nope'))?.progress).toBe('all')
    expect(
      filtersToParams({ ...DEFAULT_FILTERS, progress: 'all' }, 1, DEFAULT_PAGE_SIZE).toString()
    ).toBe('')
    expect(
      filtersToParams(
        { ...DEFAULT_FILTERS, progress: 'completed' },
        1,
        DEFAULT_PAGE_SIZE
      ).toString()
    ).toBe('progress=completed')
  })
})

describe('hasActiveFilters / clearFilters', () => {
  it('counts every filter field but not the sort', () => {
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, sortBy: 'name' })).toBe(false)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, search: 'x' })).toBe(true)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, genres: ['Drama'] })).toBe(true)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, statuses: ['Ended'] })).toBe(true)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, progress: 'completed' })).toBe(true)
  })

  it('clears every filter and keeps the sort', () => {
    expect(clearFilters('name')).toEqual({ ...DEFAULT_FILTERS, sortBy: 'name' })
    expect(hasActiveFilters(clearFilters('popularity'))).toBe(false)
  })
})

describe('more filters', () => {
  const data = [
    makeSeries({
      tvId: 1,
      name: 'A',
      voteAverage: 8.96,
      firstAirYear: 1994,
      language: 'ja',
      networks: ['HBO'],
      genres: ['Crime'],
    }),
    makeSeries({
      tvId: 2,
      name: 'B',
      voteAverage: 6,
      firstAirYear: 2005,
      language: 'ko',
      networks: ['AMC', 'Netflix'],
      genres: ['Mystery'],
    }),
    makeSeries({
      tvId: 3,
      name: 'C',
      voteAverage: null,
      firstAirYear: null,
      language: null,
      networks: [],
      genres: ['Crime', 'Mystery'],
    }),
    makeSeries({
      tvId: 4,
      name: 'D',
      voteAverage: 8.94,
      firstAirYear: 1999,
      language: 'en',
      networks: ['Netflix'],
      genres: ['Drama'],
    }),
  ]

  it('rating: compares the displayed one-decimal value, unknown excluded', () => {
    expect(names(run(data, { rating: [9, 10] }))).toEqual(['A']) // 8.96 shows as 9.0, 8.94 as 8.9
    expect(names(run(data, { rating: [8, 10] }))).toEqual(['A', 'D'])
    expect(names(run(data, { rating: [8, 8.9] }))).toEqual(['D'])
  })

  it('years: inclusive, unknown excluded only while active', () => {
    expect(names(run(data, { years: [1990, 1999] }))).toEqual(['A', 'D'])
    expect(names(run(data, { years: null }))).toEqual(['A', 'B', 'C', 'D'])
  })

  it('languages: any selected, unknown never matches', () => {
    expect(names(run(data, { languages: ['ja', 'ko'] }))).toEqual(['A', 'B'])
  })

  it('networks: any of the show networks', () => {
    expect(names(run(data, { networks: ['Netflix'] }))).toEqual(['B', 'D'])
    expect(names(run(data, { networks: ['HBO', 'AMC'] }))).toEqual(['A', 'B'])
  })

  it('genre mode: all vs any', () => {
    expect(names(run(data, { genres: ['Crime', 'Mystery'] }))).toEqual(['C'])
    expect(names(run(data, { genres: ['Crime', 'Mystery'], genreMode: 'any' }))).toEqual([
      'A',
      'B',
      'C',
    ])
    expect(names(run(data, { genreMode: 'any' }))).toEqual(['A', 'B', 'C', 'D']) // no genre → no effect
  })

  it('combines with each other and the main filters', () => {
    expect(names(run(data, { rating: [8, 10], networks: ['Netflix'] }))).toEqual(['D'])
    expect(
      names(
        run(data, {
          years: [1990, 2010],
          languages: ['ko', 'en'],
          genres: ['Mystery', 'Drama'],
          genreMode: 'any',
        })
      )
    ).toEqual(['B', 'D'])
  })

  it('parseFilters: validates ranges, lists and mode; full rating span → null', () => {
    expect(parseFilters({ rating: [8, 10] }).rating).toEqual([8, 10])
    expect(parseFilters({ rating: [7.5, 9] }).rating).toEqual([7.5, 9])
    for (const bad of [[9, 3], [-1, 11], [0, 10], [8.25, 9], [8], 'x', [8, '10'], [NaN, 9]]) {
      expect(parseFilters({ rating: bad }).rating).toBeNull()
    }
    expect(parseFilters({ years: [1990, 1999] }).years).toEqual([1990, 1999])
    expect(parseFilters({ years: [1990.5, 1999] }).years).toBeNull()
    expect(parseFilters({ years: [2000, 1990] }).years).toBeNull()
    expect(parseFilters({ languages: ['ja', 'ja', 'ko'], networks: ['HBO'] })).toMatchObject({
      languages: ['ja', 'ko'],
      networks: ['HBO'],
    })
    expect(parseFilters({ languages: ['ja', 1] }).languages).toEqual([])
    expect(parseFilters({ genreMode: 'any' }).genreMode).toBe('any')
    expect(parseFilters({ genreMode: 'nope' }).genreMode).toBe('all')
    expect(parseFilters({ genreMode: 'constructor' }).genreMode).toBe('all')
  })

  it('old saved filters load with every extra filter inactive', () => {
    const old = {
      search: 'x',
      genres: ['Drama'],
      statuses: ['Ended'],
      sortBy: 'name',
      progress: 'completed',
    }
    expect(parseFilters(old)).toMatchObject({
      rating: null,
      years: null,
      languages: [],
      networks: [],
      genreMode: 'all',
    })
    expect(extraFilterCount(parseFilters(old))).toBe(0)
  })

  it('sanitizeFilters: drops unknown languages / networks, clamps years, full span → null', () => {
    const sets = buildFilterSets(data) // years 1994–2005
    expect(
      sanitizeFilters(filters({ languages: ['ja', 'xx'], networks: ['HBO', 'Gone'] }), sets)
    ).toMatchObject({ languages: ['ja'], networks: ['HBO'] })
    expect(sanitizeFilters(filters({ years: [1980, 1999] }), sets).years).toEqual([1994, 1999])
    expect(sanitizeFilters(filters({ years: [1990, 2010] }), sets).years).toBeNull()
    expect(sanitizeFilters(filters({ years: [2020, 2030] }), sets).years).toBeNull()
    const kept = filters({ years: [1995, 2000], languages: ['ko'], networks: ['AMC'] })
    expect(sanitizeFilters(kept, sets)).toBe(kept)
  })

  it('URL: round trip, defaults omitted', () => {
    const f: Filters = {
      ...DEFAULT_FILTERS,
      genres: ['Crime'],
      genreMode: 'any',
      rating: [7.5, 10],
      years: [1990, 1999],
      languages: ['ja', 'ko'],
      networks: ['HBO & Co'],
    }
    const params = filtersToParams(f, 1, DEFAULT_PAGE_SIZE)
    expect(params.toString()).toBe(
      'genre=Crime&genreMode=any&rating=7.5-10&years=1990-1999&lang=ja&lang=ko&network=HBO+%26+Co'
    )
    expect(filtersFromParams(new URLSearchParams(params.toString()))).toEqual(f)
    expect(
      filtersToParams({ ...DEFAULT_FILTERS, genreMode: 'all' }, 1, DEFAULT_PAGE_SIZE).toString()
    ).toBe('')
  })

  it('URL: malformed ranges and unknown mode → inactive / default, still a filter param', () => {
    for (const raw of ['9-3', 'a-b', '-1-11', '5', '1e1-2', ' 8-10', '8-10-1', '0-10']) {
      expect(filtersFromParams(new URLSearchParams({ rating: raw }))?.rating).toBeNull()
    }
    expect(filtersFromParams(new URLSearchParams('years=1999-1990'))?.years).toBeNull()
    expect(filtersFromParams(new URLSearchParams('genreMode=xor'))).toEqual(DEFAULT_FILTERS)
    expect(filtersFromParams(new URLSearchParams('network=HBO'))?.networks).toEqual(['HBO'])
  })

  it('extraFilterCount / hasActiveFilters count the new filters; mode only with a genre', () => {
    expect(extraFilterCount({ ...DEFAULT_FILTERS, rating: [8, 10], networks: ['HBO'] })).toBe(2)
    expect(extraFilterCount({ ...DEFAULT_FILTERS, genreMode: 'any' })).toBe(0)
    expect(extraFilterCount({ ...DEFAULT_FILTERS, genreMode: 'any', genres: ['Crime'] })).toBe(1)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, languages: ['ja'] })).toBe(true)
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, genreMode: 'any' })).toBe(false)
  })
})

describe('close-match fallback (v0.4.116)', () => {
  const data = [
    makeSeries({ tvId: 1, name: 'Breaking Bad', genres: ['Drama'] }),
    makeSeries({ tvId: 2, name: 'The Sopranos', genres: ['Drama'] }),
    makeSeries({ tvId: 3, name: 'Bad Sisters', genres: ['Comedy'] }),
    makeSeries({ tvId: 4, name: 'Broken', genres: ['Drama'] }),
    makeSeries({ tvId: 5, name: 'Beta', actors: ['Jane Actor'] }),
  ]
  const result = (f: Partial<Filters>, rows = data) => {
    const r = filterAndSortShows(rows, filters(f), buildSearchIndex(rows))
    return { names: names(r.shows), fuzzy: r.fuzzy }
  }

  it('a typo with no exact match lists close matches, flagged fuzzy', () => {
    expect(result({ search: 'breking bad' })).toEqual({ names: ['Breaking Bad'], fuzzy: true })
    expect(result({ search: 'sopranoes' })).toEqual({ names: ['The Sopranos'], fuzzy: true })
  })

  it('any exact match → exact matches only, in the chosen sort, not fuzzy', () => {
    expect(result({ search: 'bad' })).toEqual({
      names: ['Bad Sisters', 'Breaking Bad'],
      fuzzy: false,
    })
  })

  it('other filters apply first: a typo outside the genre finds nothing', () => {
    expect(result({ search: 'breking bad', genres: ['Comedy'] })).toEqual({
      names: [],
      fuzzy: false,
    })
    expect(result({ search: 'breking', genres: ['Drama'] })).toEqual({
      names: ['Breaking Bad'],
      fuzzy: true,
    })
  })

  it('closest first, the chosen sort breaking ties', () => {
    const rows = [
      makeSeries({ tvId: 1, name: 'Mysterio' }), // 'mysteryz' → 'mysterio': 2 edits
      makeSeries({ tvId: 2, name: 'Mystery Road' }), // 1 edit
      makeSeries({ tvId: 3, name: 'Beta Mystery' }), // 1 edit, ties with Mystery Road → name sort
      makeSeries({ tvId: 4, name: 'Mysteries' }), // 3 edits: too far
    ]
    // By name alone Mysterio would come second
    expect(result({ search: 'mysteryz' }, rows)).toEqual({
      names: ['Beta Mystery', 'Mystery Road', 'Mysterio'],
      fuzzy: true,
    })
  })

  it('every query word must match some word; short words only exactly / as a prefix', () => {
    expect(result({ search: 'breking xyzzy' })).toEqual({ names: [], fuzzy: false })
    expect(result({ search: 'bda' })).toEqual({ names: [], fuzzy: false }) // 3 letters: no edits
    expect(result({ search: 'beta jane' })).toEqual({ names: ['Beta'], fuzzy: true }) // words may come from different fields
  })
})

describe('filterShows / Statistics scope', () => {
  const data = [
    makeSeries({ tvId: 1, name: 'Zed', genres: ['Crime'], firstAirYear: 1995 }),
    makeSeries({ tvId: 2, name: 'Amy', genres: ['Comedy'], firstAirYear: 2005 }),
    makeSeries({ tvId: 3, name: 'Max', genres: ['Crime'], firstAirYear: 2010 }),
  ]
  const sp = (q: string) => new URLSearchParams(q)

  it('filterShows keeps the input order and ignores the sort', () => {
    expect(names(filterShows(data, filters({ genres: ['Crime'], sortBy: 'name' })))).toEqual([
      'Zed',
      'Max',
    ])
    expect(filterShows(data, filters())).toEqual(data)
  })

  it('filterShows searches without a prebuilt index', () => {
    expect(names(filterShows(data, filters({ search: 'am' })))).toEqual(['Amy'])
  })

  it('scope codec: round trip, defaults omitted', () => {
    const scope = {
      genres: ['Crime', 'Drama'],
      genreMode: 'any' as const,
      statuses: ['Ended'],
      progress: 'inProgress' as const,
      years: [1990, 1999] as const,
    }
    const params = scopeToParams(scope)
    expect(params.toString()).toBe(
      'genre=Crime&genre=Drama&genreMode=any&status=Ended&progress=inProgress&years=1990-1999'
    )
    expect(scopeFromParams(sp(params.toString()))).toEqual(scope)
    expect(isScopeActive(scope)).toBe(true)
  })

  it('statuses: repeated `status` params in selection order, deduped; a legacy single one reads as one', () => {
    expect(
      filtersFromParams(sp('status=In+Production&status=Ended&status=In+Production'))?.statuses
    ).toEqual(['In Production', 'Ended'])
    expect(filtersFromParams(sp('status=Ended'))?.statuses).toEqual(['Ended'])
    expect(filtersFromParams(sp('status='))?.statuses).toEqual([])
    const f = { ...DEFAULT_FILTERS, statuses: ['Returning Series', 'In Production'] }
    expect(filtersToParams(f, 1, DEFAULT_PAGE_SIZE).toString()).toBe(
      'status=Returning+Series&status=In+Production'
    )
    expect(activeFilterCount(f)).toBe(1)
  })

  it('parseFilters reads a stray legacy `status` string (a tab on the old version)', () => {
    expect(parseFilters({ status: 'Ended' }).statuses).toEqual(['Ended'])
    expect(parseFilters({ status: '' }).statuses).toEqual([])
    expect(parseFilters({ statuses: ['Canceled'], status: 'Ended' }).statuses).toEqual(['Canceled'])
  })

  it('scope ignores non-scope params; an inactive scope has no params', () => {
    const scope = scopeFromParams(
      sp('q=bad&network=HBO&rating=8-10&sort=name&tab=ratings&genre=Crime')
    )
    expect(scope).toEqual({
      genres: ['Crime'],
      genreMode: 'all',
      statuses: [],
      progress: 'all',
      years: null,
    })
    expect(scopeFromParams(sp('tab=ratings&q=x'))).toEqual({
      genres: [],
      genreMode: 'all',
      statuses: [],
      progress: 'all',
      years: null,
    })
    expect(isScopeActive(scopeFromParams(sp('q=x')))).toBe(false)
    expect(scopeToParams(scopeFromParams(sp(''))).toString()).toBe('')
  })
})

describe('continueWatching', () => {
  // 10 episodes each; watched share 0.2 / 0.5 / 0.8; runtime 60 / unknown / 10 per episode
  const a = makeSeries({ tvId: 1, totalEpisodes: 10, episodesWatched: 2, episodeRuntime: 60 }) // 480 min left
  const b = makeSeries({ tvId: 2, totalEpisodes: 10, episodesWatched: 5, episodeRuntime: null }) // unknown
  const c = makeSeries({ tvId: 3, totalEpisodes: 10, episodesWatched: 8, episodeRuntime: 10 }) // 20 min left
  const notStarted = makeSeries({ tvId: 4, episodesWatched: 0 })
  const done = makeSeries({ tvId: 5, episodesWatched: 10 })
  const negative = makeSeries({ tvId: 7, episodesWatched: -1, totalEpisodes: 0 }) // hand-edited row
  const data = [a, notStarted, b, done, c, negative]
  const ids = (list: TvData) => list.map((s) => s.tvId)

  it('lists only in-progress shows, most watched first', () => {
    expect(ids(continueWatching(data, 'mostWatched', 6))).toEqual([3, 2, 1])
  })

  it('leastTime: least time left first, unknown runtime last', () => {
    expect(ids(continueWatching(data, 'leastTime', 6))).toEqual([3, 1, 2])
  })

  it('sorts before slicing, ties by share watched, never mutates', () => {
    const tie = makeSeries({ tvId: 6, totalEpisodes: 4, episodesWatched: 2, episodeRuntime: 10 }) // 20 min, share 0.5
    const input = [...data, tie]
    expect(ids(continueWatching(input, 'leastTime', 2))).toEqual([3, 6])
    expect(ids(input)).toEqual([1, 4, 2, 5, 3, 7, 6])
  })
})

describe('size=all', () => {
  it('parses all; anything else still falls back', () => {
    expect(parsePageSize('all')).toBe(PAGE_SIZE_ALL)
    for (const raw of ['ALL', 'everything', 'all ', '0'])
      expect(parsePageSize(raw)).toBe(DEFAULT_PAGE_SIZE)
  })

  it('writes size=all without a page; round trip', () => {
    const p = filtersToParams({ ...DEFAULT_FILTERS, genres: ['Drama'] }, 3, PAGE_SIZE_ALL)
    expect(p.toString()).toBe('genre=Drama&size=all')
    expect(parsePageSize(p.get('size'))).toBe(PAGE_SIZE_ALL)
  })
})

describe('mine filter (personal data)', () => {
  const a = baseSeries({ tvId: 1, name: 'A' })
  const b = baseSeries({ tvId: 2, name: 'B' })
  const personal = parsePersonal({
    '1': { favorite: true, updatedAt: 1 },
    '2': { dropped: true, myRating: 4, updatedAt: 1 },
  })
  const runMine = (mine: Filters['mine'], p = personal) =>
    filterAndSortShows([a, b], filters({ mine }), buildSearchIndex([a, b]), p).shows.map(
      (s) => s.name
    )

  it('favorites / rated / dropped; inactive keeps all', () => {
    expect(runMine('favorites')).toEqual(['A'])
    expect(runMine('rated')).toEqual(['B'])
    expect(runMine('dropped')).toEqual(['B'])
    expect(runMine(null)).toEqual(['A', 'B'])
  })

  it('notDropped: shows with no entry stay, dropped ones go', () => {
    const c = baseSeries({ tvId: 3, name: 'C' })
    expect(
      filterAndSortShows(
        [a, b, c],
        filters({ mine: 'notDropped' }),
        buildSearchIndex([a, b, c]),
        personal
      ).shows.map((s) => s.name)
    ).toEqual(['A', 'C'])
  })

  it('without personal data nothing matches an active Mine filter', () => {
    expect(
      filterAndSortShows(
        [a, b],
        filters({ mine: 'favorites' }),
        buildSearchIndex([a, b])
      ).shows.map((s) => s.name)
    ).toEqual([])
  })

  it('without personal data notDropped keeps every row (nothing is marked)', () => {
    expect(
      filterAndSortShows(
        [a, b],
        filters({ mine: 'notDropped' }),
        buildSearchIndex([a, b])
      ).shows.map((s) => s.name)
    ).toEqual(['A', 'B'])
  })

  it('parseFilters: missing (older saved filters) / unknown / inherited → null', () => {
    expect(parseFilters({}).mine).toBeNull()
    expect(parseFilters({ mine: 'nope' }).mine).toBeNull()
    expect(parseFilters({ mine: 'constructor' }).mine).toBeNull()
    expect(parseFilters({ mine: 'rated' }).mine).toBe('rated')
    expect(parseFilters({ mine: 'notDropped' }).mine).toBe('notDropped')
  })

  it('URL round trip; counts as an extra filter', () => {
    const p = filtersToParams(filters({ mine: 'favorites' }), 1, DEFAULT_PAGE_SIZE)
    expect(p.get('mine')).toBe('favorites')
    expect(filtersFromParams(p)?.mine).toBe('favorites')
    expect(filtersFromParams(new URLSearchParams('mine=notDropped'))?.mine).toBe('notDropped')
    expect(filtersFromParams(new URLSearchParams('mine=bogus'))?.mine).toBeNull()
    expect(filtersToParams(filters(), 1, DEFAULT_PAGE_SIZE).has('mine')).toBe(false)
    expect(extraFilterCount(filters({ mine: 'dropped' }))).toBe(1)
  })
})

describe('myRating sort (personal data)', () => {
  const a = baseSeries({ tvId: 1, name: 'A' })
  const b = baseSeries({ tvId: 2, name: 'B' })
  const c = baseSeries({ tvId: 3, name: 'C' })
  const d = baseSeries({ tvId: 4, name: 'D' })
  const personal = parsePersonal({
    '1': { myRating: 6, updatedAt: 1 },
    '2': { myRating: 9, updatedAt: 1 },
    '4': { myRating: 8, updatedAt: 1 },
  })
  const sorted = (sortDir: Filters['sortDir'], p: typeof personal | undefined = personal) =>
    filterAndSortShows(
      [a, b, c, d],
      filters({ sortBy: 'myRating', sortDir }),
      buildSearchIndex([a, b, c, d]),
      p
    ).shows.map((s) => s.name)

  it('highest first by default, unrated last; asc keeps unrated last', () => {
    expect(sorted(null)).toEqual(['B', 'D', 'A', 'C'])
    expect(sorted('asc')).toEqual(['A', 'D', 'B', 'C'])
  })

  it('without personal data every value is unknown → CSV order', () => {
    const none = filterAndSortShows(
      [a, b, c, d],
      filters({ sortBy: 'myRating' }),
      buildSearchIndex([a, b, c, d])
    ).shows
    expect(none.map((s) => s.name)).toEqual(['A', 'B', 'C', 'D'])
  })

  it('?sort=myRating round-trips; desc is the default direction', () => {
    const p = filtersToParams(filters({ sortBy: 'myRating' }), 1, DEFAULT_PAGE_SIZE)
    expect(p.get('sort')).toBe('myRating')
    expect(p.has('dir')).toBe(false)
    expect(filtersFromParams(p)?.sortBy).toBe('myRating')
    expect(defaultSortDir('myRating')).toBe('desc')
  })
})

describe('searchActive', () => {
  it('a query that normalizes to nothing is not an active filter (it filters nothing)', () => {
    for (const search of ['&', '!!', '  ', '—']) {
      const f = { ...DEFAULT_FILTERS, search }
      expect(searchActive(f), search).toBe(false)
      expect(hasActiveFilters(f), search).toBe(false)
    }
    expect(searchActive({ ...DEFAULT_FILTERS, search: 'pokémon' })).toBe(true)
  })
})

describe('facetCounts', () => {
  let id = 9000
  const show = (o: Parameters<typeof makeSeries>[0]) => makeSeries({ tvId: id++, ...o })
  const lib: TvData = [
    show({
      name: 'Alpha',
      genres: ['Crime', 'Mystery'],
      status: 'Ended',
      language: 'en',
      networks: ['HBO'],
    }),
    show({
      name: 'Bravo',
      genres: ['Crime'],
      status: 'Ended',
      language: 'ja',
      networks: ['Netflix'],
    }),
    show({
      name: 'Charlie',
      genres: ['Mystery', 'Drama'],
      status: 'Returning Series',
      language: 'ja',
      networks: ['HBO', 'Netflix'],
    }),
    show({
      name: 'Delta',
      genres: ['Drama'],
      status: 'Ended',
      language: 'en',
      networks: ['Netflix'],
    }),
    show({
      name: 'Echo',
      genres: ['Crime', 'Mystery', 'Drama'],
      status: 'Canceled',
      language: null,
      networks: [],
    }),
  ]
  const counts = (f: Partial<Filters> = {}) => facetCounts(lib, filters(f), buildSearchIndex(lib))
  const obj = (m: ReadonlyMap<string, number>) => Object.fromEntries(m)

  it('counts every option with no filter', () => {
    const c = counts()
    expect(obj(c.genres)).toEqual({ Crime: 3, Mystery: 3, Drama: 3 })
    expect(obj(c.statuses)).toEqual({ Ended: 3, 'Returning Series': 1, Canceled: 1 })
    expect(obj(c.languages)).toEqual({ en: 2, ja: 2 })
  })

  it('a facet ignores its own selection', () => {
    expect(obj(counts({ networks: ['HBO'] }).networks)).toEqual({ HBO: 2, Netflix: 3 })
    expect(counts({ statuses: ['Ended'] }).statuses.get('Canceled')).toBe(1)
  })

  it('other filters narrow the counts', () => {
    const c = counts({ statuses: ['Ended'] })
    expect(obj(c.languages)).toEqual({ en: 2, ja: 1 })
    expect(c.genres.get('Mystery')).toBe(1)
  })

  it('All mode counts the combination, Any mode the genre', () => {
    expect(obj(counts({ genres: ['Crime'] }).genres)).toEqual({ Crime: 3, Mystery: 2, Drama: 1 })
    expect(obj(counts({ genres: ['Crime'], genreMode: 'any' }).genres)).toEqual({
      Crime: 3,
      Mystery: 3,
      Drama: 3,
    })
  })

  it('a multi-network show counts toward each network', () => {
    expect(obj(counts().networks)).toEqual({ HBO: 2, Netflix: 3 })
  })

  it('includes the search', () => {
    expect(obj(counts({ search: 'charlie' }).languages)).toEqual({ ja: 1 })
  })

  it('every option count equals the list with that option chosen', () => {
    const bases: Partial<Filters>[] = [
      {},
      { statuses: ['Ended'] },
      { genres: ['Mystery'] },
      { genres: ['Crime'], genreMode: 'any' },
      { networks: ['Netflix'], languages: ['ja'] },
    ]
    const sets = buildFilterSets(lib)
    for (const base of bases) {
      const c = counts(base)
      const listLen = (f: Partial<Filters>) =>
        filterShows(lib, filters({ ...base, ...f }), buildSearchIndex(lib)).length
      for (const s of sets.statuses) expect(c.statuses.get(s) ?? 0).toBe(listLen({ statuses: [s] }))
      for (const l of sets.languages)
        expect(c.languages.get(l) ?? 0).toBe(listLen({ languages: [l] }))
      for (const n of sets.networks) expect(c.networks.get(n) ?? 0).toBe(listLen({ networks: [n] }))
      for (const g of sets.genres) {
        const current = base.genres ?? []
        const genres = base.genreMode === 'any' ? [g] : [...new Set([...current, g])]
        expect(c.genres.get(g) ?? 0).toBe(listLen({ genres }))
      }
    }
  })
})
