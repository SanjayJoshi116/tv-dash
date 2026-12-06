// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { useRef } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { useScrollRestoration } from './useScrollRestoration'

afterEach(cleanup)

const scrollTo = vi.fn()

function Scroller() {
  const ref = useRef<HTMLDivElement>(null)
  useScrollRestoration(ref)
  return <div ref={ref} />
}

const setup = (initial: string) => {
  scrollTo.mockClear()
  Element.prototype.scrollTo = scrollTo as unknown as Element['scrollTo']
  const router = createMemoryRouter([{ path: '*', element: <Scroller /> }], {
    initialEntries: [initial],
  })
  render(<RouterProvider router={router} />)
  scrollTo.mockClear()
  return router
}

// canonical-urls (0.4.214)
it('a replace that only fixes the path spelling keeps the scroll', async () => {
  const router = setup('/Stats/')
  await act(() => router.navigate('/stats', { replace: true }))
  expect(scrollTo).not.toHaveBeenCalled()
})

it('a replace to another page still starts at the top', async () => {
  const router = setup('/Stats/')
  await act(() => router.navigate('/shows', { replace: true }))
  expect(scrollTo).toHaveBeenCalledWith(0, 0)
})
