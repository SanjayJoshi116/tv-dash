import { useCallback, useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, Empty, Typography } from 'antd'
import { CloseCircleOutlined, DownloadOutlined } from '@ant-design/icons'
import type { TvData } from '../types/series'
import { useTvData } from '../context/useTvDataContext'
import { usePersonal } from '../context/usePersonal'
import { StatsBar } from '../components/StatsBar'
import { ChartsSection } from '../components/ChartsSection'
import { DataGate } from '../components/DataGate'
import { StatisticsSkeleton } from '../components/skeletons/StatisticsSkeleton'
import { StatsScopeBar } from '../components/StatsScopeBar'
import { InsightsCard } from '../components/InsightsCard'
import { buildInsights } from '../utils/insights'
import { exportFileName, statsExport } from '../utils/exportData'
import { downloadBlob } from '../utils/download'
import { useTheme } from '../ThemeContext'
import { useRatingScale } from '../hooks/useRatingScale'
import { KEEP_SCROLL_STATE } from '../hooks/useScrollRestoration'
import { SECTION_GAP } from '../constants/layout'
import { drillTo, type DrillTarget } from '../utils/statsNav'
import type { ChartTab } from '../utils/chartTabs'
import { SEARCH_CODECS, withPageParams, type StatsSearch } from '../routes/search'
import { countLabel, formatCount } from '../utils/format'
import { useGo } from '../routes/useGo'
import {
  DEFAULT_SCOPE,
  buildFilterSets,
  filterShows,
  isScopeActive,
  pickScope,
  sanitizeFilters,
  scopeFilters,
  scopeFromParams,
  scopeToParams,
  type Scope,
} from '../utils/showFilters'

const { Text } = Typography

// The page's URL state (scope + chart tab): the Statistics codec, routes/search.ts
const codec = SEARCH_CODECS.statistics
// `prev` with the codec's state changed; foreign params (?theme=) kept
const rewrite = (prev: URLSearchParams, change: Partial<StatsSearch>) =>
  withPageParams('statistics', prev, codec.write({ ...codec.parse(prev), ...change }))

export function StatisticsPage() {
  const tvData = useTvData()
  return (
    <DataGate state={tvData} fallback={<StatisticsSkeleton />} whole>
      {(data) => <StatisticsContent data={data} />}
    </DataGate>
  )
}

// Inside the gate: the scope needs the loaded library (sanitizing, subset)
function StatisticsContent({ data }: { data: TvData }) {
  const go = useGo()
  // Own ratings for the Ratings tab's personal charts
  const { marks: personal } = usePersonal()
  const theme = useTheme()
  // The whole library's cutoffs (the scope never moves them)
  const ratingScale = useRatingScale()
  const [searchParams, setSearchParams] = useSearchParams()

  // The chart group lives in the URL (?tab=, omitted for Overview); unknown → Overview
  const { tab: activeTab, scope: urlScope } = codec.parse(searchParams)

  // The scope lives in the URL only (Shows param names; never saved — plain /stats is the whole
  // library). Keyed on its canonical param string, so the subset and every chart memo only
  // recompute when the scope itself changes. Values not in the library are dropped.
  const sets = useMemo(() => buildFilterSets(data), [data])
  const scopeKey = scopeToParams(urlScope).toString()
  const scope = useMemo(
    () =>
      pickScope(
        sanitizeFilters(scopeFilters(scopeFromParams(new URLSearchParams(scopeKey))), sets)
      ),
    [scopeKey, sets]
  )
  const active = isScopeActive(scope)
  // The scope links / drill-downs keep (none for the whole library)
  const linkScope = active ? scope : undefined
  const subset = useMemo(
    () => (active ? filterShows(data, scopeFilters(scope)) : data),
    [active, data, scope]
  )
  // Insights follow the scope (and their links keep it, like drill-down)
  const insights = useMemo(() => buildInsights(subset), [subset])

  // Canonical URL in one replace (no history entry), the codec's writer: default / unknown tab
  // dropped, scope written back sanitized, other Shows params (q, sort, page, …) removed, keys in
  // the codec's order (scope, then tab); other params (?theme=) kept, first
  const canonical = useMemo(
    () => rewrite(searchParams, { scope, tab: activeTab }).toString(),
    [searchParams, scope, activeTab]
  )
  useEffect(() => {
    if (canonical !== searchParams.toString())
      setSearchParams(new URLSearchParams(canonical), { replace: true })
  }, [canonical, searchParams, setSearchParams])

  // Stable callbacks so ChartsSection's memo holds. Tab / scope changes push (Back undoes them)
  // without scrolling the page.
  const onTabChange = useCallback(
    (tab: ChartTab) => {
      setSearchParams((prev) => rewrite(prev, { tab }), { state: KEEP_SCROLL_STATE })
    },
    [setSearchParams]
  )

  const onScopeChange = useCallback(
    (next: Scope) => {
      setSearchParams((prev) => rewrite(prev, { scope: next }), {
        state: KEEP_SCROLL_STATE,
      })
    },
    [setSearchParams]
  )
  const clearScope = useCallback(() => onScopeChange(DEFAULT_SCOPE), [onScopeChange])

  // Export: summary + every chart's data for the shows in scope (scope null = whole library)
  const handleExport = () => {
    const json = JSON.stringify(statsExport(subset, active ? scope : null), null, 2)
    downloadBlob(exportFileName('stats', new Date()), 'application/json', json)
  }

  // Drill-down keeps the scope (scope + the clicked element)
  const onDrill = useCallback(
    (target: DrillTarget) => go(drillTo(target, linkScope)),
    [go, linkScope]
  )

  return (
    <>
      <StatsScopeBar data={data} scope={scope} onChange={onScopeChange} />
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
          marginTop: -12,
          marginBottom: SECTION_GAP,
        }}
      >
        {active && (
          <>
            <Text type="secondary" id="stats-scope-summary">
              Statistics for {formatCount(subset.length)} of{' '}
              {countLabel(data.length, ['show', 'shows'])}
            </Text>
            <Button
              type="link"
              size="small"
              icon={<CloseCircleOutlined />}
              onClick={clearScope}
              style={{ padding: 0 }}
            >
              Clear scope
            </Button>
          </>
        )}
        <Button
          id="stats-export"
          size="small"
          icon={<DownloadOutlined />}
          onClick={handleExport}
          aria-label={
            active
              ? `Export statistics for ${countLabel(subset.length, ['show', 'shows'])} as JSON`
              : 'Export statistics as JSON'
          }
          style={{ marginLeft: 'auto' }}
        >
          Export JSON
        </Button>
      </div>
      {subset.length || !active ? (
        <>
          <StatsBar data={subset} scope={linkScope} ratingScale={ratingScale} />
          {/* No outer margin of its own (Dashboard stacks it); spaced here, only when shown */}
          {insights.length > 0 && (
            <div style={{ marginBottom: SECTION_GAP }}>
              <InsightsCard insights={insights} theme={theme} scope={linkScope} />
            </div>
          )}
          <ChartsSection
            data={subset}
            activeTab={activeTab}
            onTabChange={onTabChange}
            onDrill={onDrill}
            scope={linkScope}
            personal={personal}
          />
        </>
      ) : (
        <Empty description="No shows in this scope">
          <Button type="primary" onClick={clearScope}>
            Clear scope
          </Button>
        </Empty>
      )}
    </>
  )
}
