// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { TvDataProvider } from './TvDataProvider'
import {
  useShow,
  useTvData,
  useTvMeta,
  type TvDataState,
  type TvDataValue,
  type TvMetaValue,
} from './useTvDataContext'
import { createTvDataStore, type TvDataStore } from '../data/tvDataStore'
import { VALID_CSV, VALID_ROW, csv, withId } from '../utils/parseSeriesCsv.fixture'
import { getTvIndex } from '../utils/tvIndex'
import { fakeResponse, stubFetch } from '../utils/csvFetch.fixture'
import { tvId } from '../utils/series.fixture'

// Each test gets its own store (the app's page-wide one would carry data between tests)
const stores: TvDataStore[] = []
const newStore = () => {
  const store = createTvDataStore()
  stores.push(store)
  return store
}

afterEach(() => {
  cleanup()
  stores.splice(0).forEach((s) => s.dispose())
  vi.unstubAllGlobals()
})

// Records every data / meta value the provider hands out
function setup(...bodies: string[]) {
  stubFetch(...bodies.map((b) => fakeResponse(b)))
  const data: TvDataValue[] = []
  const meta: TvMetaValue[] = []
  function Probe() {
    data.push(useTvData())
    meta.push(useTvMeta())
    return null
  }
  render(
    <TvDataProvider store={newStore()}>
      <Probe />
    </TvDataProvider>
  )
  return { data, meta, last: () => ({ data: data[data.length - 1], meta: meta[meta.length - 1] }) }
}

it('an unchanged refresh changes only the meta value', async () => {
  const probe = setup(VALID_CSV, VALID_CSV)
  await waitFor(() => expect(probe.last().data!.status).toBe('ready'))
  const before = probe.last()
  await act(async () => {
    await before.meta!.refresh()
  })
  const after = probe.last()
  expect(after.data).toBe(before.data)
  expect(after.meta).not.toBe(before.meta)
  expect(after.meta!.loadedAt).not.toBeNull()
})

it('a changed refresh changes the data value too, with a new index', async () => {
  const probe = setup(VALID_CSV, csv(VALID_ROW, withId('2')))
  await waitFor(() => expect(probe.last().data!.status).toBe('ready'))
  const before = probe.last().data
  await act(async () => {
    await probe.last().meta!.refresh()
  })
  const after = probe.last().data
  expect(after).not.toBe(before)
  expect(after!.status === 'ready' && getTvIndex(after!.data).byId.has(tvId(2))).toBe(true)
})

it('a changed refresh changes the meta value as well (new loadedAt, same actions)', async () => {
  const probe = setup(VALID_CSV, csv(VALID_ROW, withId('2')))
  await waitFor(() => expect(probe.last().data!.status).toBe('ready'))
  const before = probe.last().meta
  await new Promise((r) => setTimeout(r, 5))
  await act(async () => {
    await before!.refresh()
  })
  const after = probe.last().meta
  expect(after).not.toBe(before)
  expect(after!.loadedAt!).toBeGreaterThan(before!.loadedAt!)
  expect(after!.refresh).toBe(before!.refresh)
})

it('a big-file progress step re-renders neither a data nor a meta consumer', async () => {
  // A hand-driven store: only openProgress changes
  const real = newStore()
  let snapshot: TvDataState = { ...real.getSnapshot(), openProgress: null }
  const listeners = new Set<() => void>()
  const store = {
    subscribe: (l: () => void) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    getSnapshot: () => snapshot,
    start: () => {},
    dispose: () => {},
  }
  let renders = 0
  function Probe() {
    renders++
    useTvData()
    useTvMeta()
    return null
  }
  render(
    <TvDataProvider store={store}>
      <Probe />
    </TvDataProvider>
  )
  const before = renders
  act(() => {
    snapshot = { ...snapshot, openProgress: { name: 'big.csv', percent: 40 } }
    listeners.forEach((l) => l())
  })
  expect(renders).toBe(before)
})

it('the hooks throw outside the provider', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const Bare = () => {
    useTvData()
    return null
  }
  expect(() => render(<Bare />)).toThrow('useTvData must be used within TvDataProvider')
  const BareMeta = () => {
    useTvMeta()
    return null
  }
  expect(() => render(<BareMeta />)).toThrow('useTvMeta must be used within TvDataProvider')
})

describe('useShow (store selector)', () => {
  const ONE_TWO = csv(VALID_ROW, withId('2'))
  // Show 2 renamed; show 1 untouched
  const RENAMED_TWO = csv(VALID_ROW, withId('2', VALID_ROW.replace('Breaking Bad', 'Other name')))

  function renderShow(id: string, ...bodies: string[]) {
    stubFetch(...bodies.map((b) => fakeResponse(b)))
    let renders = 0
    let refresh!: () => Promise<boolean>
    function Meta() {
      refresh = useTvMeta().refresh
      return null
    }
    function ShowProbe() {
      renders++
      const lookup = useShow(id)
      return <p>{lookup.status === 'found' ? lookup.show.name : lookup.status}</p>
    }
    const utils = render(
      <TvDataProvider store={newStore()}>
        <Meta />
        <ShowProbe />
      </TvDataProvider>
    )
    return { ...utils, renders: () => renders, refresh: () => refresh() }
  }

  it('a refresh that changes another show only does not re-render the caller', async () => {
    const r = renderShow('1', ONE_TWO, RENAMED_TWO)
    await waitFor(() => expect(r.getByText('Breaking Bad')).toBeTruthy())
    const before = r.renders()
    await act(async () => {
      await r.refresh()
    })
    expect(r.renders()).toBe(before)
  })

  it('a refresh that changes its own show re-renders it', async () => {
    const r = renderShow('2', ONE_TWO, RENAMED_TWO)
    await waitFor(() => expect(r.getByText('Breaking Bad')).toBeTruthy())
    await act(async () => {
      await r.refresh()
    })
    expect(r.getByText('Other name')).toBeTruthy()
  })
})
