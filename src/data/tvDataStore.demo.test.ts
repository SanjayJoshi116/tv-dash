// @vitest-environment jsdom
// `?data=demo` (dev only) with a demo set that no longer parses: an error, not an endless skeleton
import { it, expect, vi, afterEach } from 'vitest'

vi.mock('../demo/demoCsv', () => ({ DEMO_CSV: 'ID,Title\n1,A', DEMO_EDGE_CSV: 'ID,Title\n1,A' }))

import { createTvDataStore } from './tvDataStore'

const store = createTvDataStore()

afterEach(() => {
  store.dispose()
  window.history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
})

it('a demo set that fails to parse shows a parse error (no unhandled rejection, no endless loading)', async () => {
  window.history.replaceState(null, '', '/?data=demo')
  const fetchFn = vi.fn()
  vi.stubGlobal('fetch', fetchFn)
  store.start()
  await vi.waitFor(() => expect(store.getSnapshot().status).toBe('error'))
  const state = store.getSnapshot()
  expect(state.status === 'error' && state.error).toMatchObject({
    kind: 'parse',
    message: expect.stringContaining('missing required columns'),
  })
  expect(state.source).toEqual({ kind: 'demo', phase: 'ready' })
  expect(fetchFn).not.toHaveBeenCalled()
})
