import { memo, useCallback, useMemo, useState, type ReactNode } from 'react'
import { Col, Row, Tabs } from 'antd'
import type { TvData } from '../types/series'
import { chartHeight as chartHeightFor, GUTTER } from '../constants/layout'
import { statusHex } from '../constants/colors'
import { useTheme } from '../ThemeContext'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { CHART_TABS, isChartTab, type ChartTab, type DrillTarget } from '../utils/statsNav'
import { CHARTS, type ChartContext } from './charts/chartTable'
import type { ChartId } from './charts/chartCount'
import { ChartActions } from './charts/ChartActions'
import { ChartTableView } from './charts/ChartTableView'
import { ExpandedChart } from './charts/ExpandedChart'
import type { Scope } from '../utils/showFilters'
import { ChartCard } from './charts/ChartCard'
import { chartRows } from './charts/chartRows'
import { MyRatingTooltipContent, ScatterTooltipContent } from './charts/ScatterTooltip'
import type { PersonalData } from '../types/personal'
import { personalRatingRows } from '../utils/personalStats'
import { parsePersonal } from '../utils/personal'
import { tooltipProps } from './charts/tooltipProps'
import { useBreakpoints } from '../hooks/useBreakpoints'
import { paletteAt } from '../utils/color'

interface Props {
  data: TvData
  // Controlled chart group (StatisticsPage keeps it in the URL)
  activeTab: ChartTab
  onTabChange: (tab: ChartTab) => void
  // A drillable chart element was clicked — the page navigates (stable callback, so memo holds)
  onDrill: (target: DrillTarget) => void
  // Active Statistics scope (undefined = whole library) — only for the table views' link targets,
  // which must match where onDrill navigates
  scope?: Scope | undefined
  // The user's personal entries (own ratings) — "Your rating vs TMDB" / "Where you disagree most"
  personal?: PersonalData
}

const NO_PERSONAL = parsePersonal({})

const TAB_LABELS: Record<ChartTab, { full: string; short: string }> = {
  overview: { full: 'Overview', short: 'Overview' },
  watchtime: { full: 'Watch Time', short: 'Time' },
  ratings: { full: 'Ratings', short: 'Ratings' },
  people: { full: 'People & Networks', short: 'People' },
}

// Statistics charts: rows derived once per data set, rendered from the chart table (CHARTS) into
// one ChartCard each, grouped into the four tabs
export const ChartsSection = memo(function ChartsSection({
  data,
  activeTab,
  onTabChange,
  onDrill,
  scope,
  personal = NO_PERSONAL,
}: Props) {
  const theme = useTheme()
  // Every Recharts series gets isAnimationActive={!reducedMotion} (the table's renders included)
  const reducedMotion = usePrefersReducedMotion()
  const screens = useBreakpoints()
  const md = !!screens.md
  const { chartColors } = theme

  // Data is stable after CSV load, so the derives run once per data set
  const rows = useMemo(() => chartRows(data), [data])
  const genreColors = useMemo(
    () => rows.genres.map((_, i) => paletteAt(chartColors, i)),
    [rows, chartColors]
  )
  const statusColors = useMemo(
    () => rows.statuses.map((s, i) => statusHex(s.key, paletteAt(chartColors, i))),
    [rows, chartColors]
  )
  const tooltip = useMemo(() => tooltipProps(theme), [theme])
  const scatterTooltip = useMemo(
    () => <ScatterTooltipContent style={tooltip.contentStyle} />,
    [tooltip]
  )
  const myRatingTooltip = useMemo(
    () => <MyRatingTooltipContent style={tooltip.contentStyle} />,
    [tooltip]
  )
  const personalRows = useMemo(() => personalRatingRows(data, personal), [data, personal])

  const ctx = useMemo<ChartContext>(
    () => ({
      rows,
      genreColors,
      statusColors,
      theme,
      tooltip,
      scatterTooltip,
      personalRows,
      myRatingTooltip,
      reducedMotion,
      md,
      chartHeight: chartHeightFor(screens),
      barHeight: md ? 260 : 200,
      yAxisWidth: md ? 110 : 70,
      onDrill,
    }),
    [
      rows,
      genreColors,
      statusColors,
      theme,
      tooltip,
      scatterTooltip,
      personalRows,
      myRatingTooltip,
      reducedMotion,
      md,
      screens,
      onDrill,
    ]
  )

  // Per card, per visit (not saved, not in the URL): which cards show their table, which is expanded
  const [tableIds, setTableIds] = useState<ReadonlySet<ChartId>>(() => new Set())
  const [expanded, setExpanded] = useState<ChartId | null>(null)
  const toggleTable = useCallback(
    (id: ChartId) =>
      setTableIds((prev) => {
        const next = new Set(prev)
        if (!next.delete(id)) next.add(id)
        return next
      }),
    []
  )
  const expandedChart = expanded ? CHARTS.find((c) => c.id === expanded) : undefined

  // The active tab's charts and the open tables, built once per ctx / tab / open set — so toggling one
  // card's table or the Expand dialog keeps every other chart's element (React skips them) and
  // doesn't rebuild O(library) table rows
  const tabCharts = useMemo(() => CHARTS.filter((c) => c.tab === activeTab), [activeTab])
  const rendered = useMemo(
    () => new Map(tabCharts.map((c) => [c.id, c.render(ctx)])),
    [tabCharts, ctx]
  )
  const tables = useMemo(
    () => new Map(tabCharts.filter((c) => tableIds.has(c.id)).map((c) => [c.id, c.table(ctx)])),
    [tabCharts, tableIds, ctx]
  )

  const tabBody = () => (
    <Row gutter={GUTTER.outer}>
      {tabCharts.map((c) => {
        // Every tab chart was rendered above (same list)
        const chart = rendered.get(c.id)
        if (!chart) return null
        const { empty, emptyText, height, node } = chart
        const table = tables.get(c.id)
        const tableMode = table != null
        // Nothing to show → no actions
        const actions = empty ? undefined : (
          <ChartActions
            id={c.id}
            title={c.title}
            tableMode={tableMode}
            onToggleTable={() => toggleTable(c.id)}
            onExpand={() => setExpanded(c.id)}
          />
        )
        return (
          <Col key={c.id} xs={c.span.xs} md={c.span.md}>
            <ChartCard
              title={c.title}
              subtitle={c.subtitle}
              extra={actions}
              theme={theme}
              empty={empty}
              emptyText={emptyText}
              height={height}
            >
              {table ? (
                <ChartTableView
                  data={table}
                  ariaLabel={`${c.title} table`}
                  height={height}
                  scope={scope}
                />
              ) : (
                node
              )}
            </ChartCard>
          </Col>
        )
      })}
    </Row>
  )

  return (
    <>
      {/* destroyOnHidden: antd keeps visited panes mounted by default — without it,
      every chart ever opened re-renders on each theme/breakpoint change. */}
      <Tabs
        destroyOnHidden
        activeKey={activeTab}
        onChange={(key) => {
          if (isChartTab(key)) onTabChange(key)
        }}
        items={
          CHART_TABS.map((key) => ({
            key,
            label: screens.sm ? TAB_LABELS[key].full : TAB_LABELS[key].short,
            // Only the active pane is mounted (destroyOnHidden) — don't render the others' charts
            children: key === activeTab ? tabBody() : null,
          })) satisfies { key: ChartTab; label: string; children: ReactNode }[]
        }
      />
      {expandedChart && (
        <ExpandedChart
          key={expandedChart.id}
          chart={expandedChart}
          ctx={ctx}
          initialTableMode={tableIds.has(expandedChart.id)}
          scope={scope}
          onClose={() => setExpanded(null)}
        />
      )}
    </>
  )
})
