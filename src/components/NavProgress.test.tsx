// @vitest-environment jsdom
import { it, expect, afterEach } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { Outlet, RouterProvider, createMemoryRouter } from 'react-router-dom'
import { NavProgress } from './NavProgress'

afterEach(cleanup)

const sleep = (ms: number) => act(() => new Promise<void>((r) => setTimeout(r, ms)))

// "/" shell with the bar; /fast is a plain element, /slow a lazy route released by hand
function setup() {
  let release!: () => void
  const gate = new Promise<void>((r) => {
    release = r
  })
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: (
          <>
            <NavProgress />
            <Outlet />
          </>
        ),
        children: [
          { index: true, element: <p>home</p> },
          { path: 'fast', element: <p>fast page</p> },
          {
            path: 'slow',
            lazy: async () => {
              await gate
              return { Component: () => <p>slow page</p> }
            },
          },
        ],
      },
    ],
    { initialEntries: ['/'] }
  )
  render(<RouterProvider router={router} />)
  return { router, release }
}

const bar = () => screen.queryByRole('progressbar', { name: 'Loading page' })

it('a navigation that finishes at once never shows the bar', async () => {
  const { router } = setup()
  await act(() => router.navigate('/fast'))
  expect(await screen.findByText('fast page')).toBeTruthy()
  await sleep(200)
  expect(bar()).toBeNull()
})

it('a slow navigation shows the bar only after 150ms, and hides it when the page arrives', async () => {
  const { router, release } = setup()
  await screen.findByText('home')
  let done!: Promise<void>
  act(() => {
    done = router.navigate('/slow')
  })
  await sleep(80)
  expect(bar()).toBeNull()
  await sleep(150)
  expect(bar()).not.toBeNull()
  await act(async () => {
    release()
    await done
  })
  expect(await screen.findByText('slow page')).toBeTruthy()
  expect(bar()).toBeNull()
})

it('keyed by location: a navigation back to an already-loaded page clears the bar at once', async () => {
  const { router, release } = setup()
  await screen.findByText('home')
  act(() => {
    void router.navigate('/slow')
  })
  await sleep(200)
  expect(bar()).not.toBeNull()
  await act(() => router.navigate('/fast'))
  expect(await screen.findByText('fast page')).toBeTruthy()
  expect(bar()).toBeNull()
  release()
})
