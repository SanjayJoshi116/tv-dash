import type { Grid } from 'antd'

// antd's breakpoint map ({ xs, sm, md, lg, xl, xxl } → matches)
export type Screens = ReturnType<typeof Grid.useBreakpoint>

// Column-count tiers by breakpoint (the named tables live in constants/ui.ts: SHOW_GRID_COLUMNS, STATS_BAR_COLUMNS)
export interface ColumnTiers {
  xxl?: number
  xl?: number
  lg?: number
  md?: number
  sm?: number
  base: number
}

// The count of the widest matching breakpoint that has a tier, else `base`
export function responsiveColumns(screens: Screens, tiers: ColumnTiers): number {
  if (screens.xxl && tiers.xxl !== undefined) return tiers.xxl
  if (screens.xl && tiers.xl !== undefined) return tiers.xl
  if (screens.lg && tiers.lg !== undefined) return tiers.lg
  if (screens.md && tiers.md !== undefined) return tiers.md
  if (screens.sm && tiers.sm !== undefined) return tiers.sm
  return tiers.base
}
