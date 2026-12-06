// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { useGo, type Go } from './useGo'
import { showPath, type AppTo } from './paths'
import { tvId } from '../utils/series.fixture'
import { pageLink } from './search'
import { stubMatchMedia } from '../hooks/matchMedia.fixture'

describe('useGo', () => {
  it('navigates to typed targets and back', async () => {
    const probe: { go?: Go } = {}
    const Probe = () => {
      probe.go = useGo()
      return null
    }
    const router = createMemoryRouter([{ path: '*', element: <Probe /> }], {
      initialEntries: ['/'],
    })
    render(<RouterProvider router={router} />)
    const go = (to: AppTo | -1) =>
      act(async () => {
        probe.go!(to)
      })
    await go(showPath(tvId(7)))
    expect(router.state.location.pathname).toBe('/shows/7')
    await go(pageLink('statistics', { tab: 'ratings' }))
    expect(router.state.location.pathname).toBe('/stats')
    expect(router.state.location.search).toBe('?tab=ratings')
    await go(-1)
    expect(router.state.location.pathname).toBe('/shows/7')
  })
})

// page-transitions (0.4.216): a page change asks for a View Transition, a query-only change and
// reduced motion don't (a stubbed document.startViewTransition records the calls)
describe('useGo view transitions', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    delete (document as { startViewTransition?: unknown }).startViewTransition
  })

  const setup = (reduced: boolean) => {
    stubMatchMedia(reduced)
    const start = vi.fn((update: () => void) => {
      update()
      const done = Promise.resolve()
      return { finished: done, ready: done, updateCallbackDone: done, skipTransition: () => {} }
    })
    Object.assign(document, { startViewTransition: start })
    const probe: { go?: Go } = {}
    const Probe = () => {
      probe.go = useGo()
      return null
    }
    const router = createMemoryRouter([{ path: '*', element: <Probe /> }], {
      initialEntries: ['/stats'],
    })
    render(<RouterProvider router={router} />)
    const go = (to: AppTo) =>
      act(async () => {
        probe.go!(to)
      })
    return { start, go, router }
  }

  it('another page → a transition; the same page with another query → none', async () => {
    const { start, go } = setup(false)
    await go(showPath(tvId(7)))
    expect(start).toHaveBeenCalledTimes(1)
    await go(pageLink('statistics', { tab: 'ratings' }))
    expect(start).toHaveBeenCalledTimes(2)
    await go(pageLink('statistics', { tab: 'people' }))
    expect(start).toHaveBeenCalledTimes(2)
  })

  it('reduced motion → no transition', async () => {
    const { start, go, router } = setup(true)
    await go(showPath(tvId(7)))
    expect(router.state.location.pathname).toBe('/shows/7')
    expect(start).not.toHaveBeenCalled()
  })
})
