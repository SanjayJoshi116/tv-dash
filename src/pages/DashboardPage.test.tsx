// @vitest-environment jsdom
// Dashboard decisions on renderWithTvData (browser side: e2e dashboard / personal specs)
import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { renderWithTvData } from '../context/tvData.fixture'
import { restoreBrowser, stubBrowser } from './pageTest.fixture'
import { DashboardPage } from './DashboardPage'
import { makeSeries } from '../utils/series.fixture'
import { HIGHLIGHT_CANDIDATES, chooseHighlights } from './dashboard/highlightCandidates'
import { localDayKey } from '../utils/format'
import { stubMatchMedia } from '../hooks/matchMedia.fixture'

beforeEach(stubBrowser)
afterEach(restoreBrowser)

// In progress: Alpha, Gamma; not started: Beta; completed: Delta
const rows = [
  makeSeries({ tvId: 1, name: 'Alpha', episodesWatched: 3, totalEpisodes: 10 }),
  makeSeries({ tvId: 2, name: 'Beta', episodesWatched: 0, totalEpisodes: 10 }),
  makeSeries({ tvId: 3, name: 'Gamma', episodesWatched: 5, totalEpisodes: 10 }),
  makeSeries({ tvId: 4, name: 'Delta', episodesWatched: 10, totalEpisodes: 10 }),
]
const section = (id: string) => document.getElementById(`dashboard-section-${id}`)

it('an empty library shows the empty state and Refresh calls refetch', async () => {
  const refetch = vi.fn()
  renderWithTvData(<DashboardPage />, { rows: [] }, { refetch })
  expect(await screen.findByText('No shows yet')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))
  expect(refetch).toHaveBeenCalledOnce()
})

it('no favorites → no Favorites section', async () => {
  renderWithTvData(<DashboardPage />, { rows })
  expect(await screen.findByText('Highlights')).toBeTruthy()
  expect(section('favorites')).toBeNull()
})

it('favorites → the section lists them, most recently watched first', async () => {
  renderWithTvData(
    <DashboardPage />,
    { rows },
    {
      personal: {
        '1': { favorite: true, updatedAt: 1 },
        '3': { favorite: true, myRating: 7, updatedAt: 1 },
      },
    }
  )
  await screen.findByText('Highlights')
  const links = [...section('favorites')!.querySelectorAll('a')].map(
    (a) => a.getAttribute('aria-label') ?? ''
  )
  expect(links).toHaveLength(2)
  expect(links[0]).toMatch(/^Gamma/)
  expect(section('favorites')!.textContent).toContain('You 7')
})

// 0.4.241 (stat-tiles "Dashboard tiles fit a phone"): compact tiles carry the full value as a hover
// title on the value block; the regular form has none
const tileValueTitles = () =>
  [...(section('stats')?.querySelectorAll('span') ?? [])]
    .filter((s) => /^[^:]+: /.test(s.textContent ?? '') && s.parentElement?.tagName === 'DIV')
    .map((s) => s.parentElement?.getAttribute('title') ?? null)

it.each([
  [390, true],
  [1280, false],
])('at %ipx the stat tiles are compact (full value on hover): %s', async (width, compact) => {
  stubMatchMedia(false, { width })
  renderWithTvData(<DashboardPage />, { rows })
  await screen.findByText('Highlights')
  const titles = tileValueTitles()
  expect(titles.length).toBeGreaterThan(0)
  for (const t of titles) expect(t != null).toBe(compact)
})

it('a dropped show leaves Continue Watching', async () => {
  renderWithTvData(
    <DashboardPage />,
    { rows },
    { personal: { '3': { dropped: true, updatedAt: 1 } } }
  )
  await screen.findByText('Highlights')
  const text = section('continue')!.textContent ?? ''
  expect(text).toContain('Alpha')
  expect(text).not.toContain('Gamma')
})

// The local day picks the three highlights (highlightCandidates.test pins the rotation itself)
it.each([new Date(2026, 11, 2, 12), new Date(2026, 11, 3, 0, 5)])(
  'Highlights shows the three chosen for the local day (%s)',
  async (now) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now)
    try {
      renderWithTvData(<DashboardPage />, { rows })
      await screen.findByText('Highlights')
      const expected = chooseHighlights(rows, localDayKey(now)).map((h) => h.label)
      const text = section('highlights')!.textContent ?? ''
      for (const label of expected) expect(text).toContain(label)
      const others = HIGHLIGHT_CANDIDATES.map((c) => c.label).filter((l) => !expected.includes(l))
      for (const label of others) expect(text).not.toContain(label)
    } finally {
      vi.useRealTimers()
    }
  }
)
