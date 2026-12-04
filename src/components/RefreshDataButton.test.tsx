// @vitest-environment jsdom
import { it, expect, afterEach, beforeEach, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { RefreshDataButton } from './RefreshDataButton'
import { stubMatchMedia } from '../hooks/matchMedia.fixture'
import type { LoadTiming } from '../utils/loadTiming'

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
