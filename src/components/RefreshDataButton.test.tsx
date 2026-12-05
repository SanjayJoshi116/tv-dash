// @vitest-environment jsdom
import { it, expect, afterEach, beforeEach, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { RefreshDataButton } from './RefreshDataButton'
import { stubMatchMedia } from '../hooks/matchMedia.fixture'
import type { LoadTiming } from '../utils/loadTiming'
import { tvId } from '../utils/series.fixture'

beforeEach(() => {
  stubMatchMedia(true)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

const TIMING: LoadTiming = { origin: 'network', fetchMs: 84, parseMs: 31, worker: false }

function hover(dev: boolean) {
  vi.stubEnv('DEV', dev)
  render(
    <RefreshDataButton
      refresh={() => Promise.resolve(true)}
      refreshing={false}
      loadedAt={Date.now()}
      loadTiming={TIMING}
      disabled={false}
    />
  )
  // antd's Tooltip opens on the wrapper's mouse enter
  fireEvent.mouseEnter(screen.getByRole('button', { name: 'Refresh data' }))
}

it('development: the tooltip adds the fetch and parse durations', async () => {
  hover(true)
  await waitFor(() =>
    expect(
      screen.getByText(/Loaded just now · fetch 84 ms · parse 31 ms — refresh data/)
    ).toBeTruthy()
  )
})

it('production: no timing text', async () => {
  hover(false)
  await waitFor(() => expect(screen.getByText(/Loaded just now — refresh data/)).toBeTruthy())
  expect(screen.queryByText(/fetch \d+ ms/)).toBeNull()
})

it("a click announces what the refresh changed, once it's published", async () => {
  const base = { refreshing: false, loadedAt: Date.now(), disabled: false }
  let resolve!: (ok: boolean) => void
  const refresh = () =>
    new Promise<boolean>((r) => {
      resolve = r
    })
  const { rerender } = render(<RefreshDataButton {...base} refresh={refresh} lastChange={null} />)
  fireEvent.click(screen.getByRole('button', { name: 'Refresh data' }))
  // The publish lands before refresh() resolves
  rerender(
    <RefreshDataButton
      {...base}
      refresh={refresh}
      lastChange={{
        origin: 'network',
        at: 1,
        change: { added: [tvId(2), tvId(3)], updated: [tvId(1)], removed: [] },
      }}
    />
  )
  resolve(true)
  await waitFor(() => expect(screen.getByText('Refreshed · 2 shows added, 1 updated')).toBeTruthy())
})

it('a publish without a click is not announced', async () => {
  const base = { refreshing: false, loadedAt: Date.now(), disabled: false }
  const refresh = () => Promise.resolve(true)
  const { rerender } = render(<RefreshDataButton {...base} refresh={refresh} lastChange={null} />)
  rerender(
    <RefreshDataButton
      {...base}
      refresh={refresh}
      lastChange={{ origin: 'network', at: 1, change: { added: [], updated: [], removed: [] } }}
    />
  )
  await new Promise((r) => setTimeout(r, 50))
  expect(screen.queryByText(/Refreshed ·/)).toBeNull()
})

it('a click whose refresh published nothing (held / declined) is not announced on a later publish', async () => {
  const base = { refreshing: false, loadedAt: Date.now(), disabled: false }
  const refresh = vi.fn(() => Promise.resolve(true))
  const { rerender } = render(<RefreshDataButton {...base} refresh={refresh} lastChange={null} />)
  fireEvent.click(screen.getByRole('button', { name: 'Refresh data' }))
  await waitFor(() => expect(refresh).toHaveBeenCalledOnce())
  // Let the resolved click settle (a render with the same lastChange)
  await new Promise((r) => setTimeout(r, 0))
  // A later auto-refresh publishes
  rerender(
    <RefreshDataButton
      {...base}
      refresh={refresh}
      lastChange={{ origin: 'network', at: 1, change: { added: [], updated: [], removed: [] } }}
    />
  )
  await new Promise((r) => setTimeout(r, 50))
  expect(screen.queryByText(/Refreshed ·/)).toBeNull()
})
