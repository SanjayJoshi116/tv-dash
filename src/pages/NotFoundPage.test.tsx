// @vitest-environment jsdom
// 404 suggestions on renderWithTvData (browser side: e2e not-found spec)
import { it, expect, beforeEach, afterEach } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { renderWithTvData } from '../context/tvData.fixture'
import { restoreBrowser, stubBrowser } from './pageTest.fixture'
import { NotFoundPage } from './NotFoundPage'

beforeEach(stubBrowser)
afterEach(restoreBrowser)

const at = (route: string) =>
  renderWithTvData(
    <NotFoundPage />,
    {},
    { path: '*', route, routes: [{ path: '/stats', element: <p>statistics page</p> }] }
  )

it('/stat suggests Statistics, and the link leads there', async () => {
  const r = at('/stat')
  const link = await screen.findByRole('link', { name: 'Statistics' })
  expect(document.getElementById('notfound-suggestion')?.textContent).toBe(
    'Did you mean Statistics?'
  )
  fireEvent.click(link)
  expect(await screen.findByText('statistics page')).toBeTruthy()
  expect(r.location().pathname).toBe('/stats')
  expect(r.pushes()).toBe(1)
})

it('an unrelated URL gets no suggestion', async () => {
  at('/wp-admin')
  expect(await screen.findByText('Page not found')).toBeTruthy()
  expect(document.getElementById('notfound-suggestion')).toBeNull()
})
