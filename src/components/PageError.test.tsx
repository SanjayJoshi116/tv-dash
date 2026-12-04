// @vitest-environment jsdom
import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { PageError } from './RouteErrors'
import { CHUNK_RELOAD_KEY } from '../utils/chunkReload'

// React / React Router log caught render errors and jsdom reports them as window 'error' events —
// expected here; keep the output clean
const swallow = (e: ErrorEvent) => e.preventDefault()
beforeEach(() => {
  sessionStorage.clear()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  window.addEventListener('error', swallow)
})
afterEach(() => {
  cleanup()
  window.removeEventListener('error', swallow)
  vi.restoreAllMocks()
})

// A page route that throws `error` on render, next to a "/" Dashboard stand-in
function renderWith(error: Error, reload: () => void) {
  const Boom = () => {
    throw error
  }
  const router = createMemoryRouter(
    [
      { path: '/', element: <p>Dashboard home</p> },
      { path: '/stats', element: <Boom />, errorElement: <PageError reload={reload} /> },
    ],
    { initialEntries: ['/stats'] }
  )
  return render(<RouterProvider router={router} />)
}

const chunkError = () =>
  new TypeError('Failed to fetch dynamically imported module: /assets/StatisticsPage-abc.js')

it('a chunk load error reloads once (Updating…), recording the time', async () => {
  const reload = vi.fn()
  renderWith(chunkError(), reload)
  await waitFor(() => expect(reload).toHaveBeenCalledOnce())
  expect(screen.queryByText('Something went wrong loading this page')).toBeNull()
  expect(sessionStorage.getItem(CHUNK_RELOAD_KEY)).toMatch(/^\d+$/)
})

it('offline: a chunk load error shows the in-layout error, no reload', async () => {
  const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  const reload = vi.fn()
  renderWith(chunkError(), reload)
  expect(await screen.findByText('Something went wrong loading this page')).toBeTruthy()
  await new Promise((r) => setTimeout(r, 50))
  expect(reload).not.toHaveBeenCalled()
  expect(sessionStorage.getItem(CHUNK_RELOAD_KEY)).toBeNull()
  onLine.mockRestore()
})

it('the same failure again within 30s → the error with Retry and Go to Dashboard, no reload', async () => {
  sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()))
  const reload = vi.fn()
  renderWith(chunkError(), reload)
  expect(await screen.findByText('Something went wrong loading this page')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy()
  expect(screen.getByRole('button', { name: /Go to Dashboard/ })).toBeTruthy()
  await new Promise((r) => setTimeout(r, 50))
  expect(reload).not.toHaveBeenCalled()
})

it('a render error never reloads; Retry reloads, Go to Dashboard navigates to /', async () => {
  const reload = vi.fn()
  renderWith(new Error('Cannot read properties of undefined'), reload)
  expect(await screen.findByText('Cannot read properties of undefined')).toBeTruthy()
  await new Promise((r) => setTimeout(r, 50))
  expect(reload).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(reload).toHaveBeenCalledOnce()
  fireEvent.click(screen.getByRole('button', { name: /Go to Dashboard/ }))
  expect(await screen.findByText('Dashboard home')).toBeTruthy()
})
