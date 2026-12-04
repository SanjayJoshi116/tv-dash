import { useMemo, useSyncExternalStore } from 'react'
import { theme } from 'antd'
import { responsiveColumns, type ColumnTiers, type Screens } from '../utils/responsiveColumns'
import { getBreakpointStore, NO_SCREENS, type BreakpointQueries } from '../utils/breakpointStore'

const serverSnapshot = () => NO_SCREENS

// The same breakpoints as antd's grid (the same media queries, min-widths from antd's own token), but
// correct on the first render: the store reads matchMedia synchronously, while antd's
// Grid.useBreakpoint() starts empty and fills in after an effect — so a remounted skeleton / grid
// rendered one column for a frame. Use this wherever a layout follows breakpoints (AppLayout and
// FilterBar keep antd's hook on purpose). Every consumer shares one store: one MediaQueryList per
// query, one frozen object per breakpoint flip.
export function useBreakpoints(): Screens {
  const { token } = theme.useToken()
  const { screenXSMax, screenSM, screenMD, screenLG, screenXL, screenXXL } = token
  const queries = useMemo<BreakpointQueries>(
    () => ({
      xs: `(max-width: ${screenXSMax}px)`,
      sm: `(min-width: ${screenSM}px)`,
      md: `(min-width: ${screenMD}px)`,
      lg: `(min-width: ${screenLG}px)`,
      xl: `(min-width: ${screenXL}px)`,
      xxl: `(min-width: ${screenXXL}px)`,
    }),
    [screenXSMax, screenSM, screenMD, screenLG, screenXL, screenXXL]
  )
  const store = getBreakpointStore(queries)
  return useSyncExternalStore(store.subscribe, store.getSnapshot, serverSnapshot)
}

// The column count for `tiers` at the current width (first render included)
export function useResponsiveColumns(tiers: ColumnTiers): number {
  return responsiveColumns(useBreakpoints(), tiers)
}
