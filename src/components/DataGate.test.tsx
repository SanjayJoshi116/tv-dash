// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { DataGate, type DataGateState } from './DataGate'
import type { TvSeries, TvData } from '../types/series'
import type { TvDataError } from '../utils/dataError'

afterEach(cleanup)

const show = { tvId: 1, name: 'Alpha' } as TvSeries
const noop = () => {}
const loading = (): DataGateState => ({ status: 'loading', refetch: noop })
const failed = (error: TvDataError, refetch = noop): DataGateState => ({
  status: 'error',
  error,
  refetch,
})
const ready = (data: TvData): DataGateState => ({ status: 'ready', data, refetch: noop })
const HTTP_500: TvDataError = {
  kind: 'http',
  status: 500,
  message: 'HTTP 500 Internal Server Error',
}
const names = (data: TvData) => <p>{data.map((s) => s.name).join(',') || 'empty'}</p>

it('loading → spinner with the tip (after its 200ms delay), children not called', async () => {
  const children = vi.fn(names)
  render(
    <DataGate state={loading()} tip="Loading series...">
      {children}
    </DataGate>
  )
  expect(await screen.findByText('Loading series...')).toBeTruthy()
  expect(children).not.toHaveBeenCalled()
})

it('loading with a fallback → the fallback instead of the spinner', () => {
  const children = vi.fn(names)
  render(
    <DataGate state={loading()} tip="Loading series..." fallback={<p>page skeleton</p>}>
      {children}
    </DataGate>
  )
  expect(screen.getByText('page skeleton')).toBeTruthy()
  expect(screen.queryByText('Loading series...')).toBeNull()
  expect(children).not.toHaveBeenCalled()
})

it('a fallback is only for loading: error and data ignore it', () => {
  const { unmount } = render(
    <DataGate state={failed(HTTP_500)} fallback={<p>page skeleton</p>}>
      {names}
    </DataGate>
  )
  expect(screen.queryByText('page skeleton')).toBeNull()
  expect(screen.getByText('Server error')).toBeTruthy()
  unmount()
  render(
    <DataGate state={ready([show])} fallback={<p>page skeleton</p>}>
      {names}
    </DataGate>
  )
  expect(screen.queryByText('page skeleton')).toBeNull()
  expect(screen.getByText('Alpha')).toBeTruthy()
})

it('error → cause-specific title + description, Retry calls refetch', () => {
  const refetch = vi.fn()
  const children = vi.fn(names)
  render(<DataGate state={failed(HTTP_500, refetch)}>{children}</DataGate>)
  expect(screen.getByText('Server error')).toBeTruthy()
  expect(screen.getByText(/HTTP 500 Internal Server Error/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(refetch).toHaveBeenCalledOnce()
  expect(children).not.toHaveBeenCalled()
})

it('404 → "Data file not found" with where to put the file', () => {
  render(
    <DataGate state={failed({ kind: 'http', status: 404, message: 'HTTP 404 Not Found' })}>
      {names}
    </DataGate>
  )
  expect(screen.getByText('Data file not found')).toBeTruthy()
  expect(screen.getByText(/public\//)).toBeTruthy()
})

it('timeout → no response within 10 seconds', () => {
  render(<DataGate state={failed({ kind: 'timeout', message: 'x' })}>{names}</DataGate>)
  expect(screen.getByText("The server didn't respond")).toBeTruthy()
  expect(screen.getByText(/10 seconds/)).toBeTruthy()
})

it('loaded → children get the data', () => {
  render(<DataGate state={ready([show])}>{names}</DataGate>)
  expect(screen.getByText('Alpha')).toBeTruthy()
})

it('loaded empty data still renders children (pages own their empty state)', () => {
  render(<DataGate state={ready([])}>{names}</DataGate>)
  expect(screen.getByText('empty')).toBeTruthy()
})

// navigator.onLine is read by useOnlineStatus; flip it and fire the event
const setOnline = (value: boolean) => {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => value })
  act(() => {
    window.dispatchEvent(new Event(value ? 'online' : 'offline'))
  })
}

it('offline error → "You\'re offline", no Copy details; back online → refetch once', () => {
  const refetch = vi.fn()
  setOnline(false)
  render(
    <DataGate state={failed({ kind: 'network', message: 'Failed to fetch' }, refetch)}>
      {names}
    </DataGate>
  )
  expect(screen.getByText("You're offline")).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Copy details' })).toBeNull()
  expect(refetch).not.toHaveBeenCalled()
  setOnline(true)
  expect(refetch).toHaveBeenCalledOnce()
  expect(screen.getByText("Couldn't reach the server")).toBeTruthy()
})

it('online error → Copy details writes title + description + cause', async () => {
  setOnline(true)
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  render(<DataGate state={failed(HTTP_500)}>{names}</DataGate>)
  fireEvent.click(screen.getByRole('button', { name: 'Copy details' }))
  expect(writeText).toHaveBeenCalledWith(
    'Server error\nThe server answered HTTP 500 Internal Server Error.\nCause: http 500'
  )
  expect(await screen.findByText('Copied')).toBeTruthy()
})

it('partial data: lists get it with a "Loading more…" hint; a `whole` page shows its fallback', () => {
  const partial: DataGateState = { status: 'ready', data: [show], partial: true, refetch: noop }
  const { unmount } = render(<DataGate state={partial}>{names}</DataGate>)
  expect(screen.getByText('Alpha')).toBeTruthy()
  expect(screen.getByRole('status').textContent).toBe('Loading more…')
  unmount()
  render(
    <DataGate state={partial} fallback={<p>skeleton</p>} whole>
      {names}
    </DataGate>
  )
  expect(screen.getByText('skeleton')).toBeTruthy()
  expect(screen.queryByText('Alpha')).toBeNull()
})

it('full data shows no hint, also on a `whole` page', () => {
  render(
    <DataGate state={ready([show])} whole>
      {names}
    </DataGate>
  )
  expect(screen.getByText('Alpha')).toBeTruthy()
  expect(screen.queryByText('Loading more…')).toBeNull()
})
