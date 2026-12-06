// @vitest-environment jsdom
// keep-list-alive (0.4.215, 0.4.218): Shows renders through the kept tree and stays mounted behind
// Show Detail, on renderWithTvData with a layout that mirrors AppLayout's rule (kept tree first,
// one instance per visit; the other routes only while it isn't visible)
import { it, expect, beforeEach, afterEach } from 'vitest'
import { act, screen, waitFor } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { renderWithTvData } from '../context/tvData.fixture'
import { restoreBrowser, stubBrowser } from '../pages/pageTest.fixture'
import { makeSeries } from '../utils/series.fixture'
import { SHOWS_SEARCH_ID } from '../utils/searchFocus'
import { KeptPage, useKeptPage } from './KeptPage'

beforeEach(stubBrowser)
afterEach(restoreBrowser)

const rows = Array.from({ length: 12 }, (_, i) =>
  makeSeries({ tvId: i + 1, name: `Show ${i + 1}`, genres: [i % 2 ? 'Drama' : 'Crime'] })
)

function Layout() {
  const { kept, visible } = useKeptPage()
  return (
    <>
      {kept && <KeptPage key={kept.visit} kept={kept} visible={visible} />}
      {!visible && (
        <Routes>
          <Route path="/shows/:id" element={<p>show detail</p>} />
          <Route path="*" element={<p>elsewhere</p>} />
        </Routes>
      )}
    </>
  )
}

const searchField = () => document.getElementById(SHOWS_SEARCH_ID)
// Activity hides its tree with display: none on the top host nodes
const isHidden = (el: Element | null) => {
  for (let n = el; n; n = n.parentElement)
    if (n instanceof HTMLElement && n.style.display === 'none') return true
  return false
}

const setup = async () => {
  const r = renderWithTvData(<Layout />, { rows }, { path: '*', route: '/shows?genre=Drama' })
  // the Shows page is lazy: its first import can pass waitFor's 1 s default under a loaded run
  await waitFor(() => expect(searchField()).not.toBeNull(), { timeout: 10_000 })
  return r
}

it('opening a show hides the very Shows instance; Back shows it again with its filters — the first time too', async () => {
  const { router } = await setup()
  const field = searchField()
  await act(() => router.navigate('/shows/2'))
  expect(screen.getByText('show detail')).toBeTruthy()
  // Kept: the same node, hidden, still on its own URL
  expect(searchField()).toBe(field)
  expect(isHidden(field)).toBe(true)

  await act(() => router.navigate(-1))
  expect(router.state.location.search).toBe('?genre=Drama')
  expect(screen.queryByText('show detail')).toBeNull()
  expect(searchField()).toBe(field)
  expect(isHidden(field)).toBe(false)
})

it('a fresh visit to Shows from Show Detail is a new instance', async () => {
  const { router } = await setup()
  const field = searchField()
  await act(() => router.navigate('/shows/2'))
  await act(() => router.navigate('/shows'))
  await waitFor(() => expect(searchField()).not.toBeNull())
  expect(searchField()).not.toBe(field)
})

it('another show in between keeps it: Back twice returns to the list', async () => {
  const { router } = await setup()
  await act(() => router.navigate('/shows/2'))
  await act(() => router.navigate('/shows/3'))
  expect(isHidden(searchField())).toBe(true)
  await act(() => router.navigate(-1))
  expect(screen.getByText('show detail')).toBeTruthy()
  await act(() => router.navigate(-1))
  expect(router.state.location.pathname).toBe('/shows')
  expect(isHidden(searchField())).toBe(false)
})

it('going elsewhere (g t → Statistics) drops the kept list', async () => {
  const { router } = await setup()
  await act(() => router.navigate('/shows/2'))
  await act(() => router.navigate('/stats'))
  expect(screen.getByText('elsewhere')).toBeTruthy()
  expect(searchField()).toBeNull()
})
