// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { DataGate, type DataGateState } from './DataGate'
import type { TvSeries } from '../types/series'

afterEach(cleanup)

const show = { tvId: 1, name: 'Alpha' } as TvSeries
const state = (over: Partial<DataGateState>): DataGateState => ({ data: [], loading: false, error: null, refetch: () => {}, ...over })
const names = (data: TvSeries[]) => <p>{data.map(s => s.name).join(',') || 'empty'}</p>

it('loading → spinner with the tip (after its 200ms delay), children not called', async () => {
  const children = vi.fn(names)
  render(<DataGate state={state({ loading: true })} tip="Loading series...">{children}</DataGate>)
  expect(await screen.findByText('Loading series...')).toBeTruthy()
  expect(children).not.toHaveBeenCalled()
})

it('loading with a fallback → the fallback instead of the spinner', () => {
  const children = vi.fn(names)
  render(<DataGate state={state({ loading: true })} tip="Loading series..." fallback={<p>page skeleton</p>}>{children}</DataGate>)
  expect(screen.getByText('page skeleton')).toBeTruthy()
  expect(screen.queryByText('Loading series...')).toBeNull()
  expect(children).not.toHaveBeenCalled()
})

it('a fallback is only for loading: error and data ignore it', () => {
  const { unmount } = render(<DataGate state={state({ error: 'HTTP 500' })} fallback={<p>page skeleton</p>}>{names}</DataGate>)
  expect(screen.queryByText('page skeleton')).toBeNull()
  expect(screen.getByText('Failed to load data')).toBeTruthy()
  unmount()
  render(<DataGate state={state({ data: [show] })} fallback={<p>page skeleton</p>}>{names}</DataGate>)
  expect(screen.queryByText('page skeleton')).toBeNull()
  expect(screen.getByText('Alpha')).toBeTruthy()
})

it('error → message + description, Retry calls refetch', () => {
  const refetch = vi.fn()
  const children = vi.fn(names)
  render(<DataGate state={state({ error: 'HTTP 500', refetch })}>{children}</DataGate>)
  expect(screen.getByText('Failed to load data')).toBeTruthy()
  expect(screen.getByText('HTTP 500')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(refetch).toHaveBeenCalledOnce()
  expect(children).not.toHaveBeenCalled()
})

it('loaded → children get the data', () => {
  render(<DataGate state={state({ data: [show] })}>{names}</DataGate>)
  expect(screen.getByText('Alpha')).toBeTruthy()
})

it('loaded empty data still renders children (pages own their empty state)', () => {
  render(<DataGate state={state({})}>{names}</DataGate>)
  expect(screen.getByText('empty')).toBeTruthy()
})

it('loading wins over an error', async () => {
  render(<DataGate state={state({ loading: true, error: 'stale' })}>{names}</DataGate>)
  expect(screen.queryByText('Failed to load data')).toBeNull()
  expect(await screen.findByText('Loading...')).toBeTruthy()
})

// navigator.onLine is read by useOnlineStatus; flip it and fire the event
const setOnline = (value: boolean) => {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => value })
  act(() => { window.dispatchEvent(new Event(value ? 'online' : 'offline')) })
}

it("offline error → \"You're offline\", no Copy details; back online → refetch once", () => {
  const refetch = vi.fn()
  setOnline(false)
  render(<DataGate state={state({ error: 'Failed to fetch', refetch })}>{names}</DataGate>)
  expect(screen.getByText("You're offline")).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Copy details' })).toBeNull()
  expect(refetch).not.toHaveBeenCalled()
  setOnline(true)
  expect(refetch).toHaveBeenCalledOnce()
  expect(screen.getByText('Failed to load data')).toBeTruthy()
})

it('online error → Copy details writes title + description', async () => {
  setOnline(true)
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  render(<DataGate state={state({ error: 'HTTP 500' })}>{names}</DataGate>)
  fireEvent.click(screen.getByRole('button', { name: 'Copy details' }))
  expect(writeText).toHaveBeenCalledWith('Failed to load data\nHTTP 500')
  expect(await screen.findByText('Copied')).toBeTruthy()
})
