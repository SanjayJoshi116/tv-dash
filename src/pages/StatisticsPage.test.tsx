// @vitest-environment jsdom
// Statistics tab / scope decisions on renderWithTvData (browser side: e2e statistics / personal)
import { it, expect, beforeEach, afterEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { renderWithTvData } from '../context/tvData.fixture'
import { restoreBrowser, stubBrowser } from './pageTest.fixture'
import { StatisticsPage } from './StatisticsPage'
import { makeSeries } from '../utils/series.fixture'

beforeEach(stubBrowser)
afterEach(restoreBrowser)

const rows = [
  makeSeries({ tvId: 1, name: 'Alpha', genres: ['Crime'], voteAverage: 8 }),
  makeSeries({ tvId: 2, name: 'Beta', genres: ['Drama'], voteAverage: 6 }),
  makeSeries({ tvId: 3, name: 'Gamma', genres: ['Drama'], voteAverage: 7 }),
]
const at = (route: string, options = {}) =>
  renderWithTvData(<StatisticsPage />, { rows }, { path: '/stats', route, ...options })

it('?tab=ratings is kept; an unknown tab is corrected away with replace', async () => {
  const kept = at('/stats?tab=ratings')
  await screen.findByText('Your rating vs TMDB')
  expect(kept.location().search).toBe('?tab=ratings')
  kept.unmount()

  const bad = at('/stats?tab=nope')
  await waitFor(() => expect(bad.location().search).toBe(''))
  expect(bad.pushes()).toBe(0)
})

it('a genre scope narrows the statistics', async () => {
  at('/stats?genre=Drama')
  expect((await screen.findByText(/Statistics for/)).textContent).toBe(
    'Statistics for 2 of 3 shows'
  )
})

it('a scope with no shows offers Clear scope', async () => {
  at('/stats?genre=Crime&progress=notStarted')
  expect(await screen.findByText('No shows in this scope')).toBeTruthy()
  expect(screen.getAllByRole('button', { name: /Clear scope/ }).length).toBeGreaterThan(0)
})

it('personal rating charts: empty without ratings, listed with them', async () => {
  const none = at('/stats?tab=ratings')
  expect(await screen.findAllByText(/No shows rated by you yet/)).toHaveLength(2)
  none.unmount()

  at('/stats?tab=ratings', {
    personal: { '1': { myRating: 3, updatedAt: 1 }, '2': { myRating: 7, updatedAt: 1 } },
  })
  await waitFor(() => expect(document.querySelectorAll('#disagreement-list li')).toHaveLength(2))
  expect(document.querySelector('#disagreement-list li')?.textContent).toContain('Alpha')
})
