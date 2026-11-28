import type { To } from 'react-router-dom'
import { showsLink, type ShowsLinkInput } from './showsLink'
import type { Scope } from './showFilters'

// Statistics chart groups (ChartsSection's Tabs), in tab order. The URL carries one as ?tab=
// (omitted for the first, Overview).
export const CHART_TABS = ['overview', 'watchtime', 'ratings', 'people'] as const
export type ChartTab = (typeof CHART_TABS)[number]
export const DEFAULT_CHART_TAB: ChartTab = 'overview'

// Own values only — `constructor` / `toString` are not tabs
export function isChartTab(x: unknown): x is ChartTab {
  return typeof x === 'string' && (CHART_TABS as readonly string[]).includes(x)
}

// What a chart element leads to: a filtered Shows list or one show. ChartsSection only reports
// it (onDrill); StatisticsPage navigates (components never call navigate).
export type DrillTarget = { kind: 'shows'; link: ShowsLinkInput } | { kind: 'show'; tvId: number }

// Shows targets go through showsLink (the one safe data → URL path), combined with the active
// Statistics scope; a show is /shows/<integer id>
export function drillTo(target: DrillTarget, scope?: Scope): To {
  return target.kind === 'show' ? `/shows/${target.tvId}` : showsLink(target.link, scope)
}
