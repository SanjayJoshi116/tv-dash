import { describe, it, expect } from 'vitest'
import { canonicalPath, matchPage, navKeyFor, pathOf, rowOf } from './matchPage'

const pageOf = (pathname: string) => matchPage(pathname)?.row.page ?? null

describe('matchPage', () => {
  it('root → dashboard', () => {
    expect(pageOf('/')).toBe('dashboard')
  })

  it('/shows → shows (exact row before the param row)', () => {
    expect(pageOf('/shows')).toBe('shows')
  })

  it('/shows/12 → showDetail with its params', () => {
    const m = matchPage('/shows/12')
    expect(m?.row.page).toBe('showDetail')
    expect(m?.params.id).toBe('12')
  })

  it('matches like the router: case-insensitive, trailing slash ignored', () => {
    expect(pageOf('/Stats/')).toBe('statistics')
    expect(pageOf('/SHOWS/')).toBe('shows')
  })

  it('unknown → null', () => {
    expect(pageOf('/does-not-exist')).toBeNull()
    expect(pageOf('/shows/1/extra')).toBeNull()
  })
})

describe('pathOf / rowOf / navKeyFor', () => {
  it('reads paths from the table', () => {
    expect(pathOf('showDetail')).toBe('/shows/:id')
    expect(pathOf('statistics')).toBe('/stats')
  })

  it('selects the own nav item, else the parent', () => {
    expect(navKeyFor(rowOf('statistics'))).toBe('/stats')
    expect(navKeyFor(rowOf('showDetail'))).toBe('/shows')
  })
})

describe('canonicalPath', () => {
  it('lowercases static segments, drops trailing / doubled slashes; params as written', () => {
    expect(canonicalPath('/Stats/')).toBe('/stats')
    expect(canonicalPath('/SHOWS//')).toBe('/shows')
    expect(canonicalPath('/Shows/1396/')).toBe('/shows/1396')
    expect(canonicalPath('/shows/AbC')).toBe('/shows/AbC')
    expect(canonicalPath('//')).toBe('/')
  })

  it('already canonical → itself; unknown → null', () => {
    for (const p of ['/', '/shows', '/shows/12', '/stats']) expect(canonicalPath(p)).toBe(p)
    expect(canonicalPath('/Wp-Admin')).toBeNull()
    expect(canonicalPath('/shows/1/extra')).toBeNull()
  })

  it('is idempotent', () => {
    for (const p of ['/Stats/', '/Shows/12/', '/', '/SHOWS', '/shows/a%20b']) {
      const once = canonicalPath(p)
      expect(once).not.toBeNull()
      if (once != null) expect(canonicalPath(once)).toBe(once)
    }
  })
})
