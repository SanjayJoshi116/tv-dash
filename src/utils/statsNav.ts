import type { TvId } from '../types/series'
import { showsLink, type ShowsLinkInput } from './showsLink'
import type { Scope } from './showFilters'
import { showPath, type AppTo } from '../routes/paths'

// What a chart element leads to: a filtered Shows list or one show. ChartsSection only reports
// it (onDrill); StatisticsPage navigates (components never call navigate).
export type DrillTarget = { kind: 'shows'; link: ShowsLinkInput } | { kind: 'show'; tvId: TvId }

// Shows targets go through showsLink (the one safe data → URL path), combined with the active
// Statistics scope; a show is /shows/<integer id>
export function drillTo(target: DrillTarget, scope?: Scope): AppTo {
  return target.kind === 'show' ? showPath(target.tvId) : showsLink(target.link, scope)
}
