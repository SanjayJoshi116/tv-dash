import { describe, it, expect } from 'vitest'
import type { Path } from 'react-router-dom'
import { showsLink } from './showsLink'
import { DEFAULT_FILTERS, DEFAULT_SCOPE, filtersFromParams } from './showFilters'

const parts = (to: ReturnType<typeof showsLink>) => to as Partial<Path>
const back = (to: ReturnType<typeof showsLink>) =>
  filtersFromParams(new URLSearchParams(parts(to).search))

const HOSTILE = [
  'Sci-Fi & Fantasy',
  'a&genre=b',
  'x#frag',
  'why?',
  'a/b/../c',
  '100%',
  '//evil.example',
  'javascript:alert(1)',
  'Amélie — 東京 🎬',
  ' spaced ',
]

describe('showsLink', () => {
  it('always targets the literal /shows path, with no hash', () => {
    for (const v of HOSTILE) {
      for (const to of [
        showsLink({ genre: v }),
        showsLink({ status: v }),
        showsLink({ network: v }),
        showsLink({ language: v }),
        showsLink({ q: v }),
      ]) {
        expect(parts(to).pathname).toBe('/shows')
        expect(parts(to).hash).toBeUndefined()
        expect(parts(to).search?.startsWith('?')).toBe(true)
      }
    }
  })

  it('round-trips every value as the same literal text through the Shows codec', () => {
    for (const v of HOSTILE) {
      expect(back(showsLink({ genre: v }))?.genres).toEqual([v])
      expect(back(showsLink({ status: v }))?.statuses).toEqual([v])
      expect(back(showsLink({ q: v }))?.search).toBe(v)
      expect(back(showsLink({ network: v }))?.networks).toEqual([v])
      expect(back(showsLink({ language: v }))?.languages).toEqual([v])
    }
  })

  it('sets only the given field (URL precedence clears everything else)', () => {
    expect(parts(showsLink({ genre: 'Crime' })).search).toBe('?genre=Crime')
    expect(parts(showsLink({ status: 'Ended' })).search).toBe('?status=Ended')
    expect(parts(showsLink({ q: 'Bryan Cranston' })).search).toBe('?q=Bryan+Cranston')
    expect(parts(showsLink({ progress: 'notStarted' })).search).toBe('?progress=notStarted')
    expect(back(showsLink({ progress: 'inProgress' }))).toEqual({
      ...DEFAULT_FILTERS,
      progress: 'inProgress',
    })
    expect(back(showsLink({ genre: 'Crime' }))).toEqual({ ...DEFAULT_FILTERS, genres: ['Crime'] })
    expect(parts(showsLink({ network: 'HBO Max' })).search).toBe('?network=HBO+Max')
    expect(back(showsLink({ network: 'HBO' }))).toEqual({ ...DEFAULT_FILTERS, networks: ['HBO'] })
    expect(parts(showsLink({ language: 'ja' })).search).toBe('?lang=ja')
    expect(parts(showsLink({ years: [1990, 1999] })).search).toBe('?years=1990-1999')
    expect(parts(showsLink({ rating: [8, 8.9] })).search).toBe('?rating=8-8.9')
    expect(back(showsLink({ years: [2014, 2014] }))).toEqual({
      ...DEFAULT_FILTERS,
      years: [2014, 2014],
    })
    expect(back(showsLink({ rating: [9, 10] }))).toEqual({ ...DEFAULT_FILTERS, rating: [9, 10] })
    expect(back(showsLink({ language: 'ko' }))).toEqual({ ...DEFAULT_FILTERS, languages: ['ko'] })
  })
})

describe('showsLink inside a Statistics scope', () => {
  const scope = {
    ...DEFAULT_SCOPE,
    genres: ['Crime', 'Drama'],
    genreMode: 'any' as const,
    progress: 'inProgress' as const,
    years: [1990, 2009] as const,
  }

  it('adds the clicked value to the scope', () => {
    expect(back(showsLink({ network: 'HBO' }, scope))).toEqual({
      ...DEFAULT_FILTERS,
      ...scope,
      networks: ['HBO'],
    })
  })

  it('a field set by both takes the clicked value', () => {
    expect(back(showsLink({ progress: 'completed' }, scope))?.progress).toBe('completed')
  })

  it('a genre joins All-mode scope genres (no duplicate), so the list = the scoped count', () => {
    const all = { ...DEFAULT_SCOPE, genres: ['Crime', 'Drama'] }
    expect(back(showsLink({ genre: 'Thriller' }, all))).toMatchObject({
      genres: ['Crime', 'Drama', 'Thriller'],
      genreMode: 'all',
    })
    expect(back(showsLink({ genre: 'Drama' }, all))?.genres).toEqual(['Crime', 'Drama'])
  })

  it('Any-mode scope: a listed genre narrows to itself; another falls back to the clicked genre alone', () => {
    expect(back(showsLink({ genre: 'Crime' }, scope))).toMatchObject({
      genres: ['Crime'],
      genreMode: 'all',
      progress: 'inProgress',
    })
    expect(back(showsLink({ genre: 'Comedy' }, scope))).toMatchObject({
      genres: ['Comedy'],
      genreMode: 'all',
      progress: 'inProgress',
    })
  })

  it('year ranges intersect; no overlap → the clicked range', () => {
    expect(
      back(showsLink({ years: [1990, 1999] }, { ...DEFAULT_SCOPE, years: [1995, 2020] }))?.years
    ).toEqual([1995, 1999])
    expect(back(showsLink({ years: [2014, 2014] }, scope))?.years).toEqual([2014, 2014])
    expect(back(showsLink({ genre: 'Crime' }, scope))?.years).toEqual([1990, 2009])
  })

  it('without a scope nothing else is set', () => {
    expect(back(showsLink({ network: 'HBO' }, DEFAULT_SCOPE))).toEqual({
      ...DEFAULT_FILTERS,
      networks: ['HBO'],
    })
  })
})

describe('showsLink mine', () => {
  it('links to the favorites list only', () => {
    expect(parts(showsLink({ mine: 'favorites' })).search).toBe('?mine=favorites')
    expect(back(showsLink({ mine: 'favorites' }))).toEqual({
      ...DEFAULT_FILTERS,
      mine: 'favorites',
    })
  })
})

// Today's exact URLs (typed-search-params, 0.4.212): links moved onto pageLink must not change a
// byte — saved links and e2e depend on them
describe('showsLink output (byte-for-byte)', () => {
  const search = (to: ReturnType<typeof showsLink>) => parts(to).search
  it('one field, several fields, ranges, personal filter', () => {
    expect(search(showsLink({ genre: 'Drama', years: [1990, 1999] }))).toBe(
      '?genre=Drama&years=1990-1999'
    )
    expect(search(showsLink({ rating: [8, 10] }))).toBe('?rating=8-10')
    expect(search(showsLink({ language: 'en' }))).toBe('?lang=en')
    expect(search(showsLink({ mine: 'favorites' }))).toBe('?mine=favorites')
  })

  it('inside a scope: genres join (all mode), the status / year scope is kept', () => {
    const scope = { ...DEFAULT_SCOPE, genres: ['Crime'], statuses: ['Ended'] }
    expect(search(showsLink({ genre: 'Drama' }, scope))).toBe(
      '?genre=Crime&genre=Drama&status=Ended'
    )
    const anyScope = { ...DEFAULT_SCOPE, genres: ['Crime', 'Drama'], genreMode: 'any' as const }
    expect(search(showsLink({ genre: 'Crime' }, anyScope))).toBe('?genre=Crime')
    expect(
      search(showsLink({ years: [1995, 2005] }, { ...DEFAULT_SCOPE, years: [1990, 1999] }))
    ).toBe('?years=1995-1999')
  })

  it('an empty filter still returns the `?` form', () => {
    expect(showsLink({ q: '' })).toEqual({ pathname: '/shows', search: '?' })
  })
})
