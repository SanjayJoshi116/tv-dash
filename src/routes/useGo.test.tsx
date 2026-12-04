// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { act, render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { useGo, type Go } from './useGo'
import { showPath, type AppTo } from './paths'
import { tvId } from '../utils/series.fixture'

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
    await go({ pathname: '/shows', search: '?q=x' })
    expect(router.state.location.search).toBe('?q=x')
    await go(-1)
    expect(router.state.location.pathname).toBe('/shows/7')
  })
})
