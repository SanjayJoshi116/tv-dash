// Statistics chart groups (ChartsSection's Tabs), in tab order. The URL carries one as ?tab=
// (omitted for the first, Overview). Own module (not statsNav): the Statistics URL codec
// (routes/search.ts) reads them, and statsNav → showsLink → search would be a cycle.
export const CHART_TABS = ['overview', 'watchtime', 'ratings', 'people'] as const
export type ChartTab = (typeof CHART_TABS)[number]
export const DEFAULT_CHART_TAB: ChartTab = 'overview'

// Own values only — `constructor` / `toString` are not tabs
export function isChartTab(x: unknown): x is ChartTab {
  return typeof x === 'string' && (CHART_TABS as readonly string[]).includes(x)
}

// Tab names: full on wider screens, short on phones (ChartsSection); the quick switcher's
// "Statistics › <full>" rows
export const CHART_TAB_LABELS: Record<ChartTab, { full: string; short: string }> = {
  overview: { full: 'Overview', short: 'Overview' },
  watchtime: { full: 'Watch Time', short: 'Time' },
  ratings: { full: 'Ratings', short: 'Ratings' },
  people: { full: 'People & Networks', short: 'People' },
}
