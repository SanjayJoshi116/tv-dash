import { useMemo } from 'react'
import { theme } from 'antd'
import { useMediaQuery } from './useMediaQuery'
import { responsiveColumns, type ColumnTiers, type Screens } from '../utils/responsiveColumns'

// The same breakpoints as antd's grid (the same media queries, min-widths from antd's own token), but
// correct on the first render: useMediaQuery reads matchMedia synchronously, while antd's
// Grid.useBreakpoint() starts empty and fills in after an effect — so a remounted skeleton / grid
// rendered one column for a frame. Use this wherever a column count or size comes from breakpoints.
export function useBreakpoints(): Screens {
  const { token } = theme.useToken()
  const xs = useMediaQuery(`(max-width: ${token.screenXSMax}px)`)
  const sm = useMediaQuery(`(min-width: ${token.screenSM}px)`)
  const md = useMediaQuery(`(min-width: ${token.screenMD}px)`)
  const lg = useMediaQuery(`(min-width: ${token.screenLG}px)`)
  const xl = useMediaQuery(`(min-width: ${token.screenXL}px)`)
  const xxl = useMediaQuery(`(min-width: ${token.screenXXL}px)`)
  return useMemo(() => ({ xs, sm, md, lg, xl, xxl }), [xs, sm, md, lg, xl, xxl])
}

// The column count for `tiers` at the current width (first render included)
export function useResponsiveColumns(tiers: ColumnTiers): number {
  return responsiveColumns(useBreakpoints(), tiers)
}
