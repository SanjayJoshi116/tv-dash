// @vitest-environment jsdom
// Shows URL state decisions on renderWithTvData (browser side: e2e shows-url / shows / personal)
import { it, expect, beforeEach, afterEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { renderWithTvData } from '../context/tvData.fixture'
import { restoreBrowser, stubBrowser } from './pageTest.fixture'
import { ShowsPage } from './ShowsPage'
import { makeSeries } from '../utils/series.fixture'
import { DEFAULT_FILTERS } from '../utils/showFilters'

beforeEach(stubBrowser)
afterEach(restoreBrowser)

const GENRES = ['Drama', 'Crime', 'Comedy']
// 30 shows, Show 01 … Show 30; genres cycle Drama / Crime / Comedy
const rows = Array.from({ length: 30 }, (_, i) =>
  makeSeries({
    tvId: i + 1,
    name: `Show ${String(i + 1).padStart(2, '0')}`,
    genres: [GENRES[i % 3]!],
    posterUrl: null,
  })
)

const at = (route: string, spec = {}, options = {}) =>
  renderWithTvData(<ShowsPage />, { rows, ...spec }, { path: '/shows', route, ...options })
const cardNames = () =>
  [...document.querySelectorAll('[data-grid-index]')].map(
    (el) => (el.getAttribute('aria-label') ?? '').split(',')[0]
  )

it('saved filters seed a bare URL once, with replace (no history entry)', async () => {
  const r = at('/shows', {}, { settings: { filters: { ...DEFAULT_FILTERS, genres: ['Crime'] } } })
  await waitFor(() => expect(r.location().search).toBe('?genre=Crime'))
  expect(r.pushes()).toBe(0)
  await waitFor(() => expect(cardNames()).toHaveLength(10))
})

it('a filtered URL beats the saved filters', async () => {
  const r = at(
    '/shows?genre=Comedy',
    {},
    { settings: { filters: { ...DEFAULT_FILTERS, genres: ['Crime'] } } }
  )
  await waitFor(() => expect(cardNames()).toHaveLength(10))
  expect(r.location().search).toBe('?genre=Comedy')
  expect(cardNames()[0]).toBe('Show 30')
})

it('an invalid sort and a stale genre are dropped from the URL, with replace', async () => {
  const r = at('/shows?genre=Western&sort=nope&q=Show')
  await waitFor(() => expect(r.location().search).toBe('?q=Show'))
  expect(r.pushes()).toBe(0)
})

it('page 999 is clamped to the last page once loaded — not while loading', async () => {
  const loading = at('/shows?page=999', { status: 'loading' })
  await screen.findByRole('status')
  expect(loading.location().search).toBe('?page=999')
  loading.unmount()

  const ready = at('/shows?page=999')
  await waitFor(() => expect(ready.location().search).toBe('?page=2'))
})

it('?mine=favorites lists the seeded favorites', async () => {
  at(
    '/shows?mine=favorites',
    {},
    { personal: { '2': { favorite: true, updatedAt: 1 }, '5': { favorite: true, updatedAt: 1 } } }
  )
  await waitFor(() => expect(cardNames()).toEqual(['Show 05', 'Show 02']))
})

it('?sort=myRating puts rated shows first, highest first', async () => {
  at(
    '/shows?sort=myRating',
    {},
    { personal: { '4': { myRating: 6, updatedAt: 1 }, '9': { myRating: 9, updatedAt: 1 } } }
  )
  await waitFor(() => expect(cardNames().slice(0, 2)).toEqual(['Show 09', 'Show 04']))
})

it('a search with a typo and no exact match lists close matches under a notice', async () => {
  at('/shows?q=shwo+07')
  await waitFor(() => expect(cardNames()).toEqual(['Show 07']))
  expect(document.getElementById('shows-close-matches')?.textContent).toBe(
    'No exact matches for “shwo 07” — showing close matches'
  )
  expect(document.getElementById('shows-result-count')?.textContent).toBe('1 close match')
})

it('an exact search shows no close-match notice', async () => {
  at('/shows?q=show+07')
  await waitFor(() => expect(cardNames()).toEqual(['Show 07']))
  expect(document.getElementById('shows-close-matches')).toBeNull()
  expect(document.getElementById('shows-result-count')?.textContent).toBe('1 of 30 shows')
})

it('other filters still apply to close matches: a typo outside the genre → the empty state', async () => {
  at('/shows?genre=Comedy&q=shwo+07') // Show 07 is Drama
  await screen.findByText('No shows match your filters')
  expect(document.getElementById('shows-close-matches')).toBeNull()
})
