// Test helpers: render a page or component with a given data state — no fetch mock, no real
// provider. Imported by tests only.
import { useMemo, type ReactElement, type ReactNode } from 'react'
import { render } from '@testing-library/react'
import {
  createMemoryRouter,
  RouterProvider,
  type Location,
  type NavigationType,
  type RouteObject,
} from 'react-router-dom'
import { AppThemeProvider } from '../ThemeContext'
import { PersonalProvider } from './PersonalProvider'
import type { TvData } from '../types/series'
import type { TvDataError } from '../utils/dataError'
import { parseSeriesCsv } from '../utils/parseSeriesCsv'
import { VALID_CSV } from '../utils/parseSeriesCsv.fixture'
import {
  TvDataStoreContext,
  type TvDataState,
  type TvDataValue,
  type TvMetaValue,
} from './useTvDataContext'
import type { ExternalStore } from '../hooks/useStoreSelector'
import { PERSONAL_KEY, SETTINGS_KEY } from '../utils/settings'

export type TvDataSpec =
  | { rows?: TvData; status?: 'ready' }
  | { status: 'loading' }
  | { status: 'error'; error: TvDataError }

const noop = () => {}

// A data-context value: ready with `rows` (default: the parsed VALID_CSV), loading, or failed
export function makeTvDataValue(spec: TvDataSpec = {}, refetch: () => void = noop): TvDataValue {
  if (spec.status === 'loading') return { status: 'loading', refetch }
  if (spec.status === 'error') return { status: 'error', error: spec.error, refetch }
  const data = spec.rows ?? parseSeriesCsv(VALID_CSV).rows
  return { status: 'ready', data, refetch }
}

export function makeTvMeta(partial: Partial<TvMetaValue> = {}): TvMetaValue {
  return {
    warnings: [],
    loadedAt: null,
    refreshing: false,
    refresh: () => Promise.resolve(true),
    loadTiming: null,
    lastChange: null,
    launchFailed: null,
    sinceVisit: null,
    source: { kind: 'site', phase: 'fresh' },
    opening: false,
    openFile: () => Promise.resolve({ status: 'failed', name: '', reason: 'test' }),
    switchToSiteData: noop,
    confirmForget: noop,
    undoSwitch: noop,
    recentFiles: [],
    openRecent: () => Promise.resolve({ status: 'failed', name: '', reason: 'test' }),
    refreshLocal: () => Promise.resolve({ kind: 'skipped' }),
    reconnect: () => Promise.resolve({ kind: 'skipped' }),
    pendingReplace: null,
    acceptPending: noop,
    rejectPending: noop,
    sourceOffer: null,
    acceptSourceOffer: noop,
    dismissSourceOffer: noop,
    diagnostics: () => '',
    ...partial,
  }
}

// A store whose snapshot never changes: the given data + meta values combined (useTvData / useTvMeta
// / useShow select from it)
export function createFixedStore(
  value: TvDataValue,
  meta: TvMetaValue
): ExternalStore<TvDataState> {
  const snapshot = { ...meta, ...value, meta } as TvDataState
  return { subscribe: () => noop, getSnapshot: () => snapshot }
}

export function TvDataTestProvider({
  value,
  meta = makeTvMeta(),
  children,
}: {
  value: TvDataValue
  meta?: TvMetaValue
  children: ReactNode
}) {
  // One store per value pair, so a re-render with the same values keeps the same store
  const store = useMemo(() => createFixedStore(value, meta), [value, meta])
  return <TvDataStoreContext.Provider value={store}>{children}</TvDataStoreContext.Provider>
}

interface RenderOptions {
  // Route pattern the element is mounted at (e.g. '/shows/:id') and the URL to open
  path?: string
  route?: string
  meta?: Partial<TvMetaValue>
  refetch?: () => void
  // Personal entries (raw tvdash-personal value) and saved settings (raw tvdash-settings value),
  // written to localStorage before rendering — jsdom has no IndexedDB, so PersonalProvider keeps
  // notes there too (its documented fallback). Each test file clears localStorage in beforeEach.
  personal?: Record<string, unknown>
  settings?: Record<string, unknown>
  // Extra routes next to the page (e.g. a link target); default: only the page + a catch-all
  routes?: RouteObject[]
}

// What the memory router did since the render: one record per navigation (PUSH / REPLACE / POP)
export interface NavRecord {
  action: NavigationType
  location: Location
}

// Theme provider + the fixed data store + a memory router. jsdom tests still need the usual stubs
// (matchMedia — `stubMatchMedia`, ResizeObserver) for antd's breakpoints.
export function renderWithTvData(
  ui: ReactElement,
  spec: TvDataSpec = {},
  { path = '/', route = path, meta, refetch, personal, settings, routes = [] }: RenderOptions = {}
) {
  if (personal) localStorage.setItem(PERSONAL_KEY, JSON.stringify(personal))
  if (settings) localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  const router = createMemoryRouter(
    [{ path, element: ui }, ...routes, { path: '*', element: <p>other route</p> }],
    { initialEntries: [route] }
  )
  const navigations: NavRecord[] = []
  router.subscribe((state) => {
    if (state.navigation.state === 'idle')
      navigations.push({ action: state.historyAction, location: state.location })
  })
  const result = render(
    <AppThemeProvider>
      <TvDataTestProvider value={makeTvDataValue(spec, refetch)} meta={makeTvMeta(meta)}>
        <PersonalProvider>
          <RouterProvider router={router} />
        </PersonalProvider>
      </TvDataTestProvider>
    </AppThemeProvider>
  )
  return {
    ...result,
    router,
    // The current location, and how many history entries were pushed since the render
    location: () => router.state.location,
    pushes: () => navigations.filter((n) => n.action === 'PUSH').length,
    navigations,
  }
}
