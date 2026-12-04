// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { theme } from 'antd'
import { useBreakpoints, useResponsiveColumns } from './useBreakpoints'
import { stubMatchMedia } from './matchMedia.fixture'
import { responsiveColumns } from '../utils/responsiveColumns'
import {
  getBreakpointStore,
  resetBreakpointStores,
  type BreakpointQueries,
} from '../utils/breakpointStore'
import { SHOW_GRID_COLUMNS, STATS_BAR_COLUMNS } from '../constants/layout'

afterEach(() => {
  vi.unstubAllGlobals()
})

// A fake viewport: each min-width / max-width query is answered for `width`
function stubWidth(initial: number) {
  let width = initial
  const listeners = new Set<() => void>()
  resetBreakpointStores()
  const answer = (query: string) => {
    const min = /min-width:\s*(\d+)px/.exec(query)
    const max = /max-width:\s*(\d+)px/.exec(query)
    return (!min || width >= Number(min[1])) && (!max || width <= Number(max[1]))
  }
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      media: query,
      get matches() {
        return answer(query)
      },
      addEventListener: (_: string, cb: () => void) => {
        listeners.add(cb)
      },
      removeEventListener: (_: string, cb: () => void) => {
        listeners.delete(cb)
      },
      addListener: (cb: () => void) => {
        listeners.add(cb)
      },
      removeListener: (cb: () => void) => {
        listeners.delete(cb)
      },
    }))
  )
  return {
    resize(next: number) {
      width = next
      listeners.forEach((cb) => cb())
    },
  }
}

describe('useBreakpoints', () => {
  it('is right on the first render (antd Grid.useBreakpoint starts empty)', () => {
    stubWidth(1280)
    const renders: unknown[] = []
    renderHook(() => {
      const s = useBreakpoints()
      renders.push(s)
      return s
    })
    expect(renders[0]).toEqual({ xs: false, sm: true, md: true, lg: true, xl: true, xxl: false })
  })

  it('follows the width live', () => {
    const vp = stubWidth(375)
    const { result } = renderHook(() => useBreakpoints())
    expect(result.current).toEqual({
      xs: true,
      sm: false,
      md: false,
      lg: false,
      xl: false,
      xxl: false,
    })
    act(() => vp.resize(1700))
    expect(result.current).toMatchObject({ sm: true, xxl: true, xs: false })
  })

  it("uses antd's own breakpoint min-widths", () => {
    const { matchMedia } = stubMatchMedia(false)
    renderHook(() => useBreakpoints())
    const t = theme.getDesignToken() as unknown as Record<string, number>
    const queries = matchMedia.mock.calls.map(([q]) => q)
    expect(queries).toEqual(
      expect.arrayContaining([
        `(max-width: ${t.screenXSMax}px)`,
        `(min-width: ${t.screenSM}px)`,
        `(min-width: ${t.screenMD}px)`,
        `(min-width: ${t.screenLG}px)`,
        `(min-width: ${t.screenXL}px)`,
        `(min-width: ${t.screenXXL}px)`,
      ])
    )
  })

  it('shares one object across renders and consumers', () => {
    stubWidth(1280)
    const a = renderHook(() => useBreakpoints())
    const b = renderHook(() => useBreakpoints())
    const first = a.result.current
    a.rerender()
    expect(a.result.current).toBe(first)
    expect(b.result.current).toBe(first)
    expect(Object.isFrozen(first)).toBe(true)
  })

  it('creates one MediaQueryList per query, however many consumers', () => {
    const { matchMedia } = stubMatchMedia(false)
    const hooks = Array.from({ length: 5 }, () => renderHook(() => useBreakpoints()))
    hooks.forEach((h) => h.rerender())
    expect(matchMedia).toHaveBeenCalledTimes(6)
  })

  it('a flip re-renders with a new object; no flip, no re-render', () => {
    const vp = stubWidth(1280)
    let renders = 0
    const { result } = renderHook(() => {
      renders++
      return useBreakpoints()
    })
    const before = result.current
    const rendersBefore = renders
    act(() => vp.resize(1290)) // still the same breakpoints
    expect(renders).toBe(rendersBefore)
    act(() => vp.resize(375))
    expect(result.current).not.toBe(before)
    expect(result.current).toMatchObject({ xs: true, md: false })
  })

  it('removes its listeners after the last consumer unmounts', () => {
    const mm = stubMatchMedia(false)
    const a = renderHook(() => useBreakpoints())
    const b = renderHook(() => useBreakpoints())
    expect(mm.listeners.size).toBeGreaterThan(0)
    a.unmount()
    expect(mm.listeners.size).toBeGreaterThan(0)
    b.unmount()
    expect(mm.listeners.size).toBe(0)
  })

  it('a flip while nobody listened is seen by the next consumer', () => {
    const vp = stubWidth(1280)
    renderHook(() => useBreakpoints()).unmount()
    vp.resize(375)
    const renders: unknown[] = []
    renderHook(() => {
      const s = useBreakpoints()
      renders.push(s)
      return s
    })
    expect(renders[0]).toMatchObject({ xs: true, md: false })
  })

  it('the same queries share one store until a reset', () => {
    stubMatchMedia(false)
    const queries = { xs: 'a', sm: 'b', md: 'c', lg: 'd', xl: 'e', xxl: 'f' } as BreakpointQueries
    const first = getBreakpointStore(queries)
    expect(getBreakpointStore({ ...queries })).toBe(first)
    resetBreakpointStores()
    expect(getBreakpointStore(queries)).not.toBe(first)
  })

  it('without matchMedia nothing matches', () => {
    vi.stubGlobal('matchMedia', undefined)
    const { result } = renderHook(() => useBreakpoints())
    expect(Object.values(result.current).every((v) => v === false)).toBe(true)
  })
})

describe('useResponsiveColumns', () => {
  it.each([
    [375, 2],
    [600, 3],
    [800, 4],
    [1000, 6],
    [1280, 6],
    [1700, 8],
  ])('Shows grid at %ipx → %i columns, from the first render', (width, columns) => {
    stubWidth(width)
    const renders: number[] = []
    renderHook(() => {
      const c = useResponsiveColumns(SHOW_GRID_COLUMNS)
      renders.push(c)
      return c
    })
    expect(renders[0]).toBe(columns)
  })
})

describe('responsiveColumns', () => {
  it('takes the widest matching breakpoint that has a tier, else base', () => {
    expect(
      responsiveColumns({ xxl: true, xl: true, lg: true, md: true, sm: true }, STATS_BAR_COLUMNS)
    ).toBe(6)
    // lg has no Statistics tier → falls through to md
    expect(responsiveColumns({ lg: true, md: true, sm: true }, STATS_BAR_COLUMNS)).toBe(4)
    expect(responsiveColumns({ sm: true }, STATS_BAR_COLUMNS)).toBe(2)
    expect(responsiveColumns({}, SHOW_GRID_COLUMNS)).toBe(2)
  })
})
