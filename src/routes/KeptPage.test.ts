import { describe, it, expect } from 'vitest'
import { initialKept, nextKept, type Kept } from './KeptPage'

let n = 0
const loc = (pathname: string) => ({ pathname, key: `k${++n}` })
type L = ReturnType<typeof loc>
const keep = (location: L): Kept<L> => ({ location, visit: location.key })

describe('initialKept', () => {
  it('a first load on Shows or Dashboard keeps it at once; elsewhere nothing', () => {
    const shows = loc('/shows')
    expect(initialKept(shows)).toEqual({ location: shows, visit: shows.key })
    expect(initialKept(loc('/'))).not.toBeNull()
    expect(initialKept(loc('/shows/1'))).toBeNull()
    expect(initialKept(loc('/stats'))).toBeNull()
  })
})

describe('nextKept (keep the list alive behind Show Detail)', () => {
  it('opening a show keeps the page it was opened from — the same instance', () => {
    const shows = keep(loc('/shows'))
    expect(nextKept(shows, shows.location, loc('/shows/1'))).toBe(shows)
  })

  it('arriving on Shows or Dashboard from another page starts a new visit', () => {
    const shows = loc('/shows')
    expect(nextKept(null, loc('/stats'), shows)).toEqual({ location: shows, visit: shows.key })
  })

  it('another show keeps it; Back to the kept entry shows it', () => {
    const shows = keep(loc('/shows'))
    const first = loc('/shows/1')
    const second = loc('/shows/2')
    expect(nextKept(shows, first, second)).toBe(shows)
    expect(nextKept(shows, second, first)).toBe(shows)
    expect(nextKept(shows, first, shows.location)).toBe(shows)
  })

  it('while visible, it follows its own page (filters, paging) in the same visit', () => {
    const shows = keep(loc('/shows'))
    const filtered = loc('/shows')
    expect(nextKept(shows, shows.location, filtered)).toEqual({
      location: filtered,
      visit: shows.visit,
    })
  })

  it('a fresh visit to the same page from Show Detail is a new instance', () => {
    const shows = keep(loc('/shows'))
    const fresh = loc('/shows')
    expect(nextKept(shows, loc('/shows/1'), fresh)).toEqual({ location: fresh, visit: fresh.key })
  })

  it('Dashboard → Shows is a new visit; anywhere else drops it', () => {
    const dash = keep(loc('/'))
    const shows = loc('/shows')
    expect(nextKept(dash, dash.location, shows)?.visit).toBe(shows.key)
    expect(nextKept(dash, loc('/shows/1'), loc('/stats'))).toBeNull()
    expect(nextKept(dash, dash.location, loc('/nope'))).toBeNull()
    expect(nextKept(null, loc('/stats'), loc('/shows/1'))).toBeNull()
  })
})
