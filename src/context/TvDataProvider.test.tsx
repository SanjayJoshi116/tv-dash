// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { TvDataProvider } from './TvDataProvider'
import { useTvData, useTvMeta, type TvDataValue, type TvMetaValue } from './useTvDataContext'
import { VALID_CSV, VALID_ROW, csv, withId } from '../utils/parseSeriesCsv.fixture'
import { getTvIndex } from '../utils/tvIndex'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const response = (body: string) => ({ ok: true, status: 200, statusText: 'OK', text: () => Promise.resolve(body) })

// Records every data / meta value the provider hands out
function setup(...bodies: string[]) {
  const fetchFn = vi.fn()
  bodies.forEach(b => fetchFn.mockResolvedValueOnce(response(b)))
  vi.stubGlobal('fetch', fetchFn)
  const data: TvDataValue[] = []
  const meta: TvMetaValue[] = []
  function Probe() {
    data.push(useTvData())
    meta.push(useTvMeta())
    return null
  }
  render(<TvDataProvider><Probe /></TvDataProvider>)
  return { data, meta, last: () => ({ data: data[data.length - 1], meta: meta[meta.length - 1] }) }
}

it('an unchanged refresh changes only the meta value', async () => {
  const probe = setup(VALID_CSV, VALID_CSV)
  await waitFor(() => expect(probe.last().data.status).toBe('ready'))
  const before = probe.last()
  await act(async () => { await before.meta.refresh() })
  const after = probe.last()
  expect(after.data).toBe(before.data)
  expect(after.meta).not.toBe(before.meta)
  expect(after.meta.loadedAt).not.toBeNull()
})

it('a changed refresh changes the data value too, with a new index', async () => {
  const probe = setup(VALID_CSV, csv(VALID_ROW, withId('2')))
  await waitFor(() => expect(probe.last().data.status).toBe('ready'))
  const before = probe.last().data
  await act(async () => { await probe.last().meta.refresh() })
  const after = probe.last().data
  expect(after).not.toBe(before)
  expect(after.status === 'ready' && getTvIndex(after.data).byId.has(2)).toBe(true)
})

it('the hooks throw outside the provider', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const Bare = () => { useTvData(); return null }
  expect(() => render(<Bare />)).toThrow('useTvData must be used within TvDataProvider')
})
