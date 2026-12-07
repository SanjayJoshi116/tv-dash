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

const makeCommands = () => ({
  nextTheme: vi.fn(),
  refresh: vi.fn(),
  openFile: vi.fn(),
  shortcuts: vi.fn(),
})

const renderSwitcher = (onClose = vi.fn(), commands = makeCommands()) =>
  renderWithTvData(<QuickSwitcher open onClose={onClose} data={data} commands={commands} />, {
    rows: data,
  })

// Each option's text without its aria-hidden parts (a poster placeholder's initial), like e2e
// shownTexts()
const options = () =>
  screen.getAllByRole('option').map((o) => {
    const copy = o.cloneNode(true) as HTMLElement
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove())
    return copy.textContent
  })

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

// quick-switcher-commands (0.4.213): pages and commands from their tables
const headings = () =>
  Array.from(screen.getByRole('listbox').querySelectorAll('[role="presentation"]')).map(
    (h) => h.textContent
  )

it('a page match: "ratings" lists Statistics › Ratings under Pages, a real link to the tab', async () => {
  renderSwitcher()
  const input = await screen.findByRole('combobox', { name: 'Quick switcher search' })
  fireEvent.change(input, { target: { value: 'ratings' } })
  expect(headings()).toContain('Pages')
  const link = screen.getByRole('link', { name: 'Statistics › Ratings' })
  expect(link.getAttribute('href')).toBe('/stats?tab=ratings')
})

it('a command match: "theme" lists Next theme with its T hint; Enter runs it and closes', async () => {
  const onClose = vi.fn()
  const commands = makeCommands()
  renderSwitcher(onClose, commands)
  const input = await screen.findByRole('combobox', { name: 'Quick switcher search' })
  fireEvent.change(input, { target: { value: 'theme' } })
  expect(headings()).toEqual(['Commands'])
  const option = screen.getByRole('option', { name: /Next theme/ })
  expect(option.getAttribute('aria-keyshortcuts')).toBe('t')
  expect(option.textContent).toContain('T')
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(onClose).toHaveBeenCalled()
  expect(commands.nextTheme).toHaveBeenCalledTimes(1)
})

it('groups come in order: shows, actors, creators, pages, commands, then Search all', async () => {
  renderSwitcher()
  const input = await screen.findByRole('combobox', { name: 'Quick switcher search' })
  fireEvent.change(input, { target: { value: 'r' } })
  const order = ['Shows', 'Actors', 'Creators', 'Pages', 'Commands']
  const seen = headings()
  expect(seen).toContain('Pages')
  expect(seen).toContain('Commands')
  expect(seen).toEqual([...seen].sort((a, b) => order.indexOf(a ?? '') - order.indexOf(b ?? '')))
  expect(options().at(-1)).toBe("Search all shows for 'r'")
})

it('Ctrl-click on a page row only follows the link; a plain click goes there and closes', async () => {
  const onClose = vi.fn()
  const { location } = renderSwitcher(onClose)
  const input = await screen.findByRole('combobox', { name: 'Quick switcher search' })
  fireEvent.change(input, { target: { value: 'statistics' } })
  const link = screen.getByRole('link', { name: 'Statistics' })
  fireEvent.click(link, { ctrlKey: true })
  expect(onClose).not.toHaveBeenCalled()
  fireEvent.click(link)
  expect(onClose).toHaveBeenCalledTimes(1)
  await waitFor(() => expect(location().pathname).toBe('/stats'))
})

// page-links-transition (0.4.220): a page row's plain click navigates once, through useGo — a
// page change cross-fades, a row for the current page (a chart group on /stats) doesn't
it("a page row's plain click navigates once through useGo: a transition to another page", async () => {
  const { router, pushes } = renderSwitcher()
  const navigate = vi.spyOn(router, 'navigate')
  const input = await screen.findByRole('combobox', { name: 'Quick switcher search' })
  fireEvent.change(input, { target: { value: 'statistics' } })
  fireEvent.click(screen.getByRole('link', { name: 'Statistics' }))
  await waitFor(() => expect(pushes()).toBe(1))
  expect(navigate).toHaveBeenCalledTimes(1)
  expect(navigate.mock.calls[0]?.[1]).toMatchObject({ viewTransition: true })
})

it('a chart-group row on /stats: same page, no transition', async () => {
  const { router, location } = renderWithTvData(
    <QuickSwitcher open onClose={vi.fn()} data={data} commands={makeCommands()} />,
    { rows: data },
    { path: '*', route: '/stats' }
  )
  const navigate = vi.spyOn(router, 'navigate')
  const input = await screen.findByRole('combobox', { name: 'Quick switcher search' })
  fireEvent.change(input, { target: { value: 'ratings' } })
  fireEvent.click(screen.getByRole('link', { name: 'Statistics › Ratings' }))
  await waitFor(() => expect(location().search).toContain('tab='))
  expect(navigate).toHaveBeenCalledTimes(1)
  expect(navigate.mock.calls[0]?.[1]).toMatchObject({ viewTransition: false })
})
