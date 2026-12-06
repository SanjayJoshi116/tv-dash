import { describe, it, expect } from 'vitest'
import { SEARCH_CODECS, pageLink, withPageParams } from './search'
import { DEFAULT_FILTERS, DEFAULT_SCOPE } from '../utils/showFilters'

const stats = SEARCH_CODECS.statistics
const shows = SEARCH_CODECS.shows
const params = (s: string) => new URLSearchParams(s)

describe('pageLink', () => {
  it('all defaults → the bare path', () => {
    expect(pageLink('statistics')).toBe('/stats')
    expect(pageLink('shows')).toBe('/shows')
    expect(pageLink('statistics', { tab: 'overview' })).toBe('/stats')
  })

  it('a Statistics tab / scope → { pathname, search }, scope first, tab last', () => {
    expect(pageLink('statistics', { tab: 'ratings' })).toEqual({
      pathname: '/stats',
      search: '?tab=ratings',
    })
    expect(
      pageLink('statistics', { tab: 'people', scope: { ...DEFAULT_SCOPE, genres: ['Crime'] } })
    ).toEqual({ pathname: '/stats', search: '?genre=Crime&tab=people' })
  })

  it('Shows state in the Shows codec order, defaults omitted', () => {
    expect(
      pageLink('shows', {
        filters: { ...DEFAULT_FILTERS, search: 'x', genres: ['Drama'] },
        page: 2,
      })
    ).toEqual({ pathname: '/shows', search: '?q=x&genre=Drama&page=2' })
  })
})

describe('codecs', () => {
  it('Statistics: unknown / default tab → Overview; scope read like Shows', () => {
    expect(stats.parse(params('tab=nope')).tab).toBe('overview')
    expect(stats.parse(params('tab=ratings&genre=Crime'))).toEqual({
      tab: 'ratings',
      scope: { ...DEFAULT_SCOPE, genres: ['Crime'] },
    })
  })

  it('Statistics round trip is canonical (one order whatever the input order)', () => {
    const once = stats.write(stats.parse(params('tab=ratings&status=Ended&genre=Crime')))
    expect(once.toString()).toBe('genre=Crime&status=Ended&tab=ratings')
    expect(stats.write(stats.parse(once)).toString()).toBe(once.toString())
  })

  it('Shows: no filter param → filters null (seed from saved); written as defaults', () => {
    expect(shows.parse(params('page=3')).filters).toBeNull()
    expect(shows.write(shows.parse(params('page=3'))).toString()).toBe('page=3')
  })

  it('withPageParams keeps foreign params first, replaces the codec keys', () => {
    expect(
      withPageParams(
        'statistics',
        params('theme=nord&q=x&tab=people'),
        params('tab=ratings')
      ).toString()
    ).toBe('theme=nord&tab=ratings')
  })
})
