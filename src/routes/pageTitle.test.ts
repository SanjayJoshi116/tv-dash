import { describe, it, expect } from 'vitest'
import { pageTitleFor } from './pageTitle'
import { matchPage } from './matchPage'
import type { TvData, TvSeries } from '../types/series'

// Only tvId / name matter for the title lookup
const show = (tvId: number, name: string) => ({ tvId, name }) as TvSeries
const DATA = [show(1, 'Severance'), show(2, 'Andor')]

// The title AppLayout shows for a pathname (one matchPage → pageTitleFor)
const title = ({
  path = '/',
  data = DATA,
  loading = false,
}: {
  path?: string
  data?: TvData
  loading?: boolean
}) => pageTitleFor({ match: matchPage(path), data, loading })

describe('pageTitleFor', () => {
  it('nav routes use their label', () => {
    expect(title({ path: '/' })).toBe('Dashboard')
    expect(title({ path: '/shows' })).toBe('Shows')
    expect(title({ path: '/stats' })).toBe('Statistics')
  })

  it('trailing-slash / mixed-case path gets the same title', () => {
    // react-router matches both, and so does matchPage
    expect(title({ path: '/shows/' })).toBe('Shows')
    expect(title({ path: '/Stats' })).toBe('Statistics')
    expect(title({ path: '/SHOWS//' })).toBe('Shows')
  })

  it('a show with a blank name → Untitled show', () => {
    expect(title({ path: '/shows/3', data: [...DATA, show(3, '')] })).toBe('Untitled show')
  })

  it('unknown path → Page not found', () => {
    expect(title({ path: '/does-not-exist' })).toBe('Page not found')
    expect(title({ path: '/shows/1/extra' })).toBe('Page not found')
  })

  it('known show → its name', () => {
    expect(title({ path: '/shows/2' })).toBe('Andor')
  })

  it('unknown show ID → Show not found', () => {
    expect(title({ path: '/shows/999999' })).toBe('Show not found')
    expect(title({ path: '/shows/abc' })).toBe('Show not found')
  })

  it('loading → Show Detail, even for an ID that will match', () => {
    expect(title({ path: '/shows/1', data: [], loading: true })).toBe('Show Detail')
  })

  it('error state (loaded, no data) → Show not found', () => {
    expect(title({ path: '/shows/1', data: [], loading: false })).toBe('Show not found')
  })

  it('nav routes are unaffected by loading', () => {
    expect(title({ path: '/stats', data: [], loading: true })).toBe('Statistics')
  })
})
