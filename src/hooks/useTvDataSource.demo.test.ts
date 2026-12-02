// @vitest-environment jsdom
// `?data=demo` (dev only) with a demo set that no longer parses: an error, not an endless skeleton
import { it, expect, vi, afterEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

vi.mock('../demo/demoCsv', () => ({ DEMO_CSV: 'ID,Title\n1,A' }))

import { useTvDataSource } from './useTvDataSource'

afterEach(() => {
  window.history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
})

it('a demo set that fails to parse shows a parse error (no unhandled rejection, no endless loading)', async () => {
  window.history.replaceState(null, '', '/?data=demo')
  const fetchFn = vi.fn()
  vi.stubGlobal('fetch', fetchFn)
  const { result } = renderHook(() => useTvDataSource())
  await waitFor(() => expect(result.current.status).toBe('error'))
  expect(result.current.status === 'error' && result.current.error).toMatchObject({ kind: 'parse', message: expect.stringContaining('missing required columns') })
  expect(result.current.source).toEqual({ kind: 'demo' })
  expect(fetchFn).not.toHaveBeenCalled()
})
