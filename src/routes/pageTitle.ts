import type { TvData } from '../types/series'
import type { PageMatch } from './matchPage'

export interface PageTitleInput {
  // matchPage(pathname); null = no page
  match: PageMatch | null
  data: TvData
  loading: boolean
}

// One title for the header and the browser tab (AppLayout adds the ` · APP_NAME` suffix), from the
// matched PAGES row: its `title` function (params / data / loading), else its nav label. No match
// is "Page not found". (A row with a fixed string title would need a branch here: none exists.)
export function pageTitleFor({ match, data, loading }: PageTitleInput): string {
  if (!match) return 'Page not found'
  const { row, params } = match
  if ('title' in row) return row.title({ params, data, loading })
  if ('nav' in row) return row.nav.label
  return 'Page not found'
}
