import { describe, it, expect } from 'vitest'
import { drillTo, isChartTab } from './statsNav'
import { showsLink } from './showsLink'
import { DEFAULT_SCOPE } from './showFilters'
import { tvId } from './series.fixture'

describe('drillTo (chart clicks and table links share it)', () => {
  it('a show → /shows/<integer id>', () => {
    expect(drillTo({ kind: 'show', tvId: tvId(42) })).toBe('/shows/42')
  })

  it('a list → showsLink output, with and without scope', () => {
    expect(drillTo({ kind: 'shows', link: { genre: 'Drama' } })).toEqual(
      showsLink({ genre: 'Drama' })
    )
    const scope = { ...DEFAULT_SCOPE, statuses: ['Ended'] }
    expect(drillTo({ kind: 'shows', link: { genre: 'Drama' } }, scope)).toEqual(
      showsLink({ genre: 'Drama' }, scope)
    )
  })

  it('a show target ignores the scope', () => {
    expect(
      drillTo({ kind: 'show', tvId: tvId(7) }, { ...DEFAULT_SCOPE, statuses: ['Ended'] })
    ).toBe('/shows/7')
  })
})

describe('isChartTab', () => {
  it('own values only', () => {
    expect(isChartTab('ratings')).toBe(true)
    for (const bad of ['constructor', 'toString', '', 'Ratings', null, 1])
      expect(isChartTab(bad)).toBe(false)
  })
})
