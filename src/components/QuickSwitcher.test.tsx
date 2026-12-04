// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { QuickSwitcher } from './QuickSwitcher'
import { makeSeries } from '../utils/series.fixture'
import { renderWithTvData } from '../context/tvData.fixture'
import { restoreBrowser, stubBrowser } from '../pages/pageTest.fixture'

beforeEach(stubBrowser)
afterEach(restoreBrowser)

const data = [
  makeSeries({ tvId: 1, name: 'Breaking Bad', actors: [], creators: [] }),
  makeSeries({ tvId: 2, name: 'Pokémon', actors: [], creators: [] }),
]

const renderSwitcher = (onClose = vi.fn()) =>
  renderWithTvData(<QuickSwitcher open onClose={onClose} data={data} />, { rows: data })

const options = () => screen.getAllByRole('option').map((o) => o.textContent)

// v0.4.129
it('a typo ends the results with "Did you mean <name>?"; arrow down + Enter opens the show', async () => {
  const onClose = vi.fn()
  const { location } = renderSwitcher(onClose)
  const input = await screen.findByRole('combobox', { name: 'Quick switcher search' })
  fireEvent.change(input, { target: { value: 'brekaing bad' } })
  expect(options()).toEqual(["Search all shows for 'brekaing bad'", 'Did you mean Breaking Bad?'])
  fireEvent.keyDown(input, { key: 'ArrowDown' })
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(onClose).toHaveBeenCalled()
  await waitFor(() => expect(location().pathname).toBe('/shows/1'))
})

it('an exact name match → no "Did you mean"', async () => {
  renderSwitcher()
  const input = await screen.findByRole('combobox', { name: 'Quick switcher search' })
  fireEvent.change(input, { target: { value: 'breaking' } })
  expect(options()).toEqual(['Breaking Bad', "Search all shows for 'breaking'"])
})

// v0.4.132: rows that open a show are real links (new tab, copy link); a plain click closes the dialog
it('show rows and "Did you mean" are links to the show; a plain click opens it and closes, a modified one only follows the link', async () => {
  const onClose = vi.fn()
  const { location } = renderSwitcher(onClose)
  const input = await screen.findByRole('combobox', { name: 'Quick switcher search' })
  fireEvent.change(input, { target: { value: 'brekaing bad' } })
  const dym = screen.getByRole('link', { name: 'Did you mean Breaking Bad?' })
  expect(dym.getAttribute('href')).toBe('/shows/1')
  expect(dym.tabIndex).toBe(-1)
  fireEvent.change(input, { target: { value: 'poke' } })
  const show = screen.getByRole('link', { name: 'Pokémon' })
  expect(show.getAttribute('href')).toBe('/shows/2')
  expect(screen.queryByRole('link', { name: /Search all/ })).toBeNull()
  fireEvent.click(show, { ctrlKey: true })
  expect(onClose).not.toHaveBeenCalled()
  fireEvent.click(show)
  expect(onClose).toHaveBeenCalledTimes(1)
  await waitFor(() => expect(location().pathname).toBe('/shows/2'))
})
