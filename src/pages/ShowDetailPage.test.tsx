// @vitest-environment jsdom
// Show Detail page decisions on renderWithTvData (browser side: e2e show-detail / personal specs)
import { it, expect, beforeEach, afterEach } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithTvData } from '../context/tvData.fixture'
import { restoreBrowser, stubBrowser } from './pageTest.fixture'
import { ShowDetailPage } from './ShowDetailPage'
import { readPersonalRaw } from '../utils/settings'
import { makeSeries } from '../utils/series.fixture'

beforeEach(stubBrowser)
afterEach(restoreBrowser)

const at = (route: string, spec = {}, options = {}) =>
  renderWithTvData(<ShowDetailPage />, spec, { path: '/shows/:id', route, ...options })
const storedPersonal = () => readPersonalRaw() as Record<string, Record<string, unknown>>

it('a known id renders the show with its TMDB link', async () => {
  at('/shows/1')
  expect(await screen.findByRole('heading', { name: 'Breaking Bad' })).toBeTruthy()
  expect(document.getElementById('open-on-tmdb')?.getAttribute('href')).toBe(
    'https://www.themoviedb.org/tv/1'
  )
})

it('the language shows by name, with the code on hover', async () => {
  at('/shows/7', { rows: [makeSeries({ tvId: 7, name: 'Shogun', language: 'ja' })] })
  const lang = await screen.findByText('Japanese')
  expect(lang.getAttribute('title')).toBe('ja')
})

it('an unknown numeric id renders Show not found with Browse all shows', async () => {
  at('/shows/999')
  expect(await screen.findByText('Show not found')).toBeTruthy()
  expect(screen.getByText(/No show has ID 999/)).toBeTruthy()
  expect(screen.getByRole('button', { name: /Browse all shows/ })).toBeTruthy()
  expect(document.getElementById('notfound-suggestions')).toBeNull()
})

it('a slug id suggests the matching show, and the suggestion links to it', async () => {
  at('/shows/breaking-bad')
  expect(await screen.findByText('Show not found')).toBeTruthy()
  const suggestions = document.getElementById('notfound-suggestions')!
  const link = suggestions.querySelector('a')!
  expect(link.textContent).toBe('Breaking Bad')
  expect(link.getAttribute('href')).toBe('/shows/1')
})

it('loading renders the skeleton, not "not found"', () => {
  at('/shows/1', { status: 'loading' })
  expect(screen.getByRole('status')).toBeTruthy()
  expect(screen.queryByText('Show not found')).toBeNull()
})

it('Your take: favorite and dropped update the stored personal entry', async () => {
  at('/shows/1')
  fireEvent.click(await screen.findByRole('button', { name: /Add to favorites/ }))
  await waitFor(() => expect(storedPersonal()['1']?.favorite).toBe(true))
  expect(document.getElementById('personal-favorite')?.getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(document.getElementById('personal-dropped')!)
  await waitFor(() => expect(storedPersonal()['1']?.dropped).toBe(true))
})

it('a dropped show: hero tag, then "Dropped at" first in Watch History, Time left after it', async () => {
  at(
    '/shows/1',
    { rows: [makeSeries({ tvId: 1, name: 'Alpha', episodesWatched: 4, totalEpisodes: 10 })] },
    { personal: { '1': { dropped: true, updatedAt: 1 } } }
  )
  await screen.findByRole('heading', { name: 'Alpha' })
  expect(document.getElementById('dropped-tag')?.textContent).toBe('Dropped')
  const droppedAt = document.getElementById('dropped-at')
  expect(droppedAt?.textContent).toBe('Dropped at 40 %')
  const timeLeft = document.getElementById('time-left')
  expect(timeLeft).toBeTruthy()
  expect(
    droppedAt!.compareDocumentPosition(timeLeft!) & Node.DOCUMENT_POSITION_FOLLOWING
  ).toBeTruthy()
})

it('not dropped: no Dropped tag or line', async () => {
  at('/shows/1', {
    rows: [makeSeries({ tvId: 1, name: 'Alpha', episodesWatched: 4, totalEpisodes: 10 })],
  })
  await screen.findByRole('heading', { name: 'Alpha' })
  expect(document.getElementById('dropped-tag')).toBeNull()
  expect(document.getElementById('dropped-at')).toBeNull()
})

it('Your take: a seeded rating shows next to TMDB', async () => {
  at('/shows/1', {}, { personal: { '1': { myRating: 8, updatedAt: 1 } } })
  expect((await screen.findByText(/You 8/)).textContent).toBe('You 8 · TMDB 9.5')
})

it('the notes field waits for notes to load, then holds the saved note', async () => {
  at('/shows/1', {}, { personal: { '1': { notes: 'remember this', updatedAt: 1 } } })
  const notes = (await screen.findByLabelText('Notes')) as HTMLTextAreaElement
  await waitFor(() => expect(notes.disabled).toBe(false))
  expect(notes.value).toBe('remember this')
})
