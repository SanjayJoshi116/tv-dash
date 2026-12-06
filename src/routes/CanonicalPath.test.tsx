// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { Outlet, createMemoryRouter, RouterProvider } from 'react-router-dom'
import { ALIAS_ROUTES, CanonicalPath } from './CanonicalPath'
import { PAGES } from './pages'

afterEach(cleanup)

// The app's route shape: CanonicalPath in the layout, the table's page routes, its aliases, `*`
const at = (entries: string[]) => {
  const router = createMemoryRouter(
    [
      {
        element: (
          <>
            <CanonicalPath />
            <Outlet />
          </>
        ),
        children: [
          ...PAGES.map((p) => ({ path: p.path, element: <p>{p.page}</p> })),
          ...ALIAS_ROUTES,
          { path: '*', element: <p>not found</p> },
        ],
      },
    ],
    { initialEntries: entries, initialIndex: entries.length - 1 }
  )
  render(<RouterProvider router={router} />)
  return router
}

it('an odd spelling is replaced by the canonical one, query / hash / state kept', () => {
  const router = at(['/Stats/?tab=ratings#top'])
  expect(router.state.location.pathname).toBe('/stats')
  expect(router.state.location.search).toBe('?tab=ratings')
  expect(router.state.location.hash).toBe('#top')
  expect(router.state.historyAction).toBe('REPLACE')
})

it('Show Detail too: /Shows/1396/ → /shows/1396', () => {
  expect(at(['/Shows/1396/']).state.location.pathname).toBe('/shows/1396')
})

it('a path that matches no page is left as it is', () => {
  const router = at(['/Wp-Admin'])
  expect(router.state.location.pathname).toBe('/Wp-Admin')
  expect(router.state.historyAction).toBe('POP')
})

it('an alias → its page, query kept, and Back skips it', async () => {
  const router = at(['/', '/statistics?tab=ratings'])
  expect(router.state.location.pathname).toBe('/stats')
  expect(router.state.location.search).toBe('?tab=ratings')
  await act(() => router.navigate(-1))
  expect(router.state.location.pathname).toBe('/')
})

it('an alias in another spelling (/Statistics/) lands on the canonical path', () => {
  expect(at(['/Statistics/']).state.location.pathname).toBe('/stats')
})
