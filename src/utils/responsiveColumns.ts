// antd's grid breakpoints, narrowest first
export const BREAKPOINTS = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'] as const
export type Breakpoint = (typeof BREAKPOINTS)[number]

// Breakpoint → matches (what useBreakpoints() returns; every key present)
export type Screens = Record<Breakpoint, boolean>

// Column-count tiers by breakpoint (the named tables live in constants/layout.ts: SHOW_GRID_COLUMNS, STATS_BAR_COLUMNS)
export interface ColumnTiers {
  xxl?: number
  xl?: number
  lg?: number
  md?: number
  sm?: number
  base: number
}

// The count of the widest matching breakpoint that has a tier, else `base`
export function responsiveColumns(screens: Partial<Screens>, tiers: ColumnTiers): number {
  if (screens.xxl && tiers.xxl !== undefined) return tiers.xxl
  if (screens.xl && tiers.xl !== undefined) return tiers.xl
  if (screens.lg && tiers.lg !== undefined) return tiers.lg
  if (screens.md && tiers.md !== undefined) return tiers.md
  if (screens.sm && tiers.sm !== undefined) return tiers.sm
  return tiers.base
}
