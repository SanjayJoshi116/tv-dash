import { useCallback, useMemo, useState, type ReactNode } from 'react'

import { Button, Col, Empty, Row, Typography } from 'antd'
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  PlayCircleOutlined,
  SettingOutlined,
  StarOutlined,
  VideoCameraOutlined,
} from '@ant-design/icons'
import type { TvSeries, TvData } from '../types/series'
import { useTvData } from '../context/useTvDataContext'
import { useTheme } from '../ThemeContext'
import { useRatingScale } from '../hooks/useRatingScale'
import {
  compareDescNullsLast,
  avgRating,
  completionRate,
  genreDistribution,
  ratingBuckets,
  recentFirst,
  statusDistribution,
  totalEpisodesWatched,
  totalHoursWatched,
} from '../utils/derive'
import { formatRating, localDayKey } from '../utils/format'
import {
  SECTION_GAP,
  SECTION_STACK as STACK,
  SPACING,
  cardShadow,
  GUTTER,
} from '../constants/layout'
import { STATS_TILE_INFO } from '../constants/labels'
import { completionColor, ratingColor } from '../constants/colors'
import { readSetting, writeSetting } from '../utils/settingsSchema'
import { columnEntries, moveSection, setVisible } from '../utils/dashboardLayout'
import {
  DEFAULT_LAYOUT,
  type DashboardColumn,
  type DashboardLayout,
  type LayoutEntry,
  type SectionId,
  sectionLimit,
} from './dashboard/sections'
import { CustomizeDrawer } from './dashboard/CustomizeDrawer'
import { continueCandidates, continueWatching, type ContinueOrder } from '../utils/showFilters'
import { hasNewEpisodes } from '../utils/progress'
import { getTvIndex } from '../utils/tvIndex'
import { StatCard } from '../components/StatCard'
import { useBreakpoints } from '../hooks/useBreakpoints'
import { DataGate } from '../components/DataGate'
import { DashboardSkeleton } from '../components/skeletons/DashboardSkeleton'
import { Highlights } from './dashboard/Highlights'
import { chooseHighlights } from './dashboard/highlightCandidates'
import { ContinueWatching } from './dashboard/ContinueWatching'
import { RecentlyWatched } from './dashboard/RecentlyWatched'
import { SidebarTabs } from './dashboard/SidebarTabs'
import { NotStartedList } from './dashboard/NotStartedList'
import { usePersonal } from '../context/usePersonal'
import { isDropped, isFavorite } from '../utils/personal'
import { FavoritesSection } from './dashboard/FavoritesSection'
import { ExploreCards } from './dashboard/ExploreCards'
import { WatchPickerLauncher } from './dashboard/WatchPicker'
import { InsightsCard } from '../components/InsightsCard'
import { buildInsights } from '../utils/insights'
import { milestoneProgress } from '../utils/milestones'
import { Milestones } from './dashboard/Milestones'
import { useGo } from '../routes/useGo'

const { Text } = Typography

export function DashboardPage() {
  const tvData = useTvData()
  return (
    <DataGate state={tvData} fallback={<DashboardSkeleton />} whole>
      {(data) => <DashboardContent data={data} refetch={tvData.refetch} />}
    </DataGate>
  )
}

// Rendered only with loaded data, so the memos never run during loading. Holds every derived list
// and the layout; the sections in ./dashboard/ only receive props.
function DashboardContent({ data, refetch }: { data: TvData; refetch: () => void }) {
  const go = useGo()
  const theme = useTheme()
  const ratingScale = useRatingScale()
  // A phone fits two stat tiles a row: the compact tile keeps "3,289 h" on one line
  const narrow = useBreakpoints().xs === true

  const stats = useMemo(
    () => ({
      totalEpisodes: totalEpisodesWatched(data),
      completion: completionRate(data),
      avg: avgRating(data),
      hours: totalHoursWatched(data),
    }),
    [data]
  )

  // Today's three (local day), read once per data change: a reload or the next visit picks a new day
  const highlights = useMemo(() => chooseHighlights(data, localDayKey(new Date())), [data])
  const ratingDist = useMemo(() => ratingBuckets(data), [data])

  const recentlyWatched = useMemo(() => recentFirst(data).slice(0, sectionLimit('recent')), [data])

  // Marks only (favorite / rating / dropped) — the same object while notes change, so a note typed
  // elsewhere recomputes nothing here
  const { marks: personal } = usePersonal()
  // Shows the user dropped leave the to-watch lists and the picker
  const toWatch = useMemo(() => {
    const kept = data.filter((s) => !isDropped(personal, s))
    return kept.length === data.length ? data : kept
  }, [data, personal])

  // Some unfinished show is dropped (the picker's "nothing left" message says so instead of "all finished")
  const hasDroppedUnfinished = useMemo(
    () =>
      toWatch !== data &&
      data.some(
        (s) => getTvIndex(data).view(s).progressState !== 'completed' && isDropped(personal, s)
      ),
    [toWatch, data, personal]
  )

  // Favorites, most recently watched first
  const favorites = useMemo(
    () =>
      recentFirst(data)
        .filter((s) => isFavorite(personal, s))
        .slice(0, sectionLimit('favorites')),
    [data, personal]
  )

  // Stable while the marks don't change (the picker's memos depend on it)
  const isFavoriteShow = useCallback((s: TvSeries) => isFavorite(personal, s), [personal])

  // Per visit, not saved. Sorted before slicing so "least time left" picks the right ones.
  const [continueOrder, setContinueOrder] = useState<ContinueOrder>('mostWatched')
  const inProgress = useMemo(
    () => continueWatching(toWatch, continueOrder, sectionLimit('continue')),
    [toWatch, continueOrder]
  )
  // Header count: every kept in-progress show with new episodes, not only the listed ones
  const newEpisodesCount = useMemo(
    () => continueCandidates(toWatch).filter((v) => hasNewEpisodes(v.show)).length,
    [toWatch]
  )

  const notStarted = useMemo(
    () =>
      toWatch
        .filter((s) => getTvIndex(data).view(s).progressState === 'notStarted')
        .sort((a, b) => compareDescNullsLast(a.voteAverage, b.voteAverage))
        .slice(0, sectionLimit('notStarted')),
    [data, toWatch]
  )

  const insights = useMemo(() => buildInsights(data), [data])
  const milestones = useMemo(() => milestoneProgress(data), [data])

  // Read once per mount (another tab's change applies on the next visit, like Shows filters);
  // every change saves at once — discrete clicks, no debounce
  const [layout, setLayout] = useState<DashboardLayout>(() => readSetting('dashboardLayout'))
  const [customizeOpen, setCustomizeOpen] = useState(false)
  const updateLayout = (next: DashboardLayout) => {
    setLayout(next)
    writeSetting('dashboardLayout', next)
  }
  const topGenres = useMemo(() => genreDistribution(data).slice(0, sectionLimit('tabs')), [data])
  const statuses = useMemo(() => statusDistribution(data), [data])

  if (data.length === 0) {
    return (
      <div
        style={{
          minHeight: '60vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Empty
          description={
            <>
              <Text strong>No shows yet</Text>
              <br />
              <Text type="secondary">
                Add rows to <code>public/tv_series.csv</code> to get started
              </Text>
            </>
          }
        />
        <Button style={{ marginTop: 16 }} onClick={refetch}>
          Refresh
        </Button>
      </div>
    )
  }

  const { totalEpisodes, completion, avg, hours } = stats
  const shadow = cardShadow(theme)
  const statCards = [
    {
      title: 'Shows Watched',
      value: data.length,
      prefix: <VideoCameraOutlined />,
      color: theme.chartColors[0],
      to: '/shows',
    },
    {
      title: 'Hours Watched',
      value: hours,
      suffix: 'h',
      prefix: <ClockCircleOutlined />,
      color: theme.chartColors[3],
      info: STATS_TILE_INFO.hours,
    },
    {
      title: 'Avg Rating',
      value: formatRating(avg),
      suffix: '/ 10',
      prefix: <StarOutlined />,
      color: ratingColor(avg, theme, ratingScale) ?? theme.chartText,
      info: STATS_TILE_INFO.avgRating,
    },
    {
      title: 'Episodes Watched',
      value: totalEpisodes,
      prefix: <PlayCircleOutlined />,
      color: theme.chartColors[5],
    },
    {
      title: 'Completion Rate',
      value: completion,
      suffix: '%',
      prefix: <CheckCircleOutlined />,
      color: completionColor(completion, theme),
      info: STATS_TILE_INFO.completion,
    },
  ]

  // Every section's element; null = nothing to show right now (skipped, so it leaves no gap).
  // Record<SectionId, …>: a section added to the table without a renderer fails to compile.
  const sections: Record<SectionId, ReactNode> = {
    stats: (
      <Row gutter={GUTTER.outer}>
        {statCards.map(({ title, ...card }) => (
          <Col key={title} flex="1 1 180px">
            <StatCard title={title} {...card} shadow={shadow} compact={narrow} />
          </Col>
        ))}
      </Row>
    ),
    picker: (
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <WatchPickerLauncher
          data={toWatch}
          theme={theme}
          ratingScale={ratingScale}
          go={go}
          isFavorite={isFavoriteShow}
          hasDropped={hasDroppedUnfinished}
        />
      </div>
    ),
    milestones: <Milestones milestones={milestones} theme={theme} />,
    highlights: <Highlights highlights={highlights} theme={theme} ratingScale={ratingScale} />,
    continue:
      inProgress.length > 0 ? (
        <ContinueWatching
          shows={inProgress}
          order={continueOrder}
          onOrderChange={setContinueOrder}
          theme={theme}
          go={go}
          newCount={newEpisodesCount}
        />
      ) : null,
    recent: <RecentlyWatched shows={recentlyWatched} theme={theme} />,
    favorites:
      favorites.length > 0 ? (
        <FavoritesSection shows={favorites} personal={personal} theme={theme} go={go} />
      ) : null,
    insights: insights.length > 0 ? <InsightsCard insights={insights} theme={theme} /> : null,
    tabs: (
      <SidebarTabs
        topGenres={topGenres}
        statuses={statuses}
        ratingDist={ratingDist}
        theme={theme}
      />
    ),
    notStarted: <NotStartedList shows={notStarted} theme={theme} go={go} />,
    explore: <ExploreCards theme={theme} go={go} />,
  }

  const shown = (column: DashboardColumn) =>
    columnEntries(layout, column).filter((e) => e.visible && sections[e.id] != null)
  const render = (entries: LayoutEntry[]) =>
    entries.map((e, i) => (
      // The picker button sits tucked under the stat row, as before the layout was customizable
      <div
        key={e.id}
        id={`dashboard-section-${e.id}`}
        style={e.id === 'picker' && entries[i - 1]?.id === 'stats' ? { marginTop: -8 } : undefined}
      >
        {sections[e.id]}
      </div>
    ))
  const top = shown('top')
  const main = shown('main')
  const side = shown('side')
  const bottom = shown('bottom')
  // Empty state whenever nothing renders — every section hidden, or the visible ones all have
  // nothing to show (e.g. only Continue Watching + Insights left, with neither applicable)
  const allHidden = layout.every((e) => !e.visible)
  const nothingShown = top.length + main.length + side.length + bottom.length === 0

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: SPACING.md }}>
        <Button
          id="customize-dashboard"
          size="small"
          icon={<SettingOutlined />}
          onClick={() => setCustomizeOpen(true)}
        >
          Customize
        </Button>
      </div>

      {nothingShown ? (
        <div id="dashboard-all-hidden" style={{ marginTop: SECTION_GAP }}>
          <Empty
            description={
              <>
                <Text strong>
                  {allHidden
                    ? 'Every Dashboard section is hidden'
                    : 'Nothing to show in the visible sections'}
                </Text>
                <br />
                <Text type="secondary">Choose what to show in Customize</Text>
              </>
            }
          >
            <Button
              type="primary"
              icon={<SettingOutlined />}
              onClick={() => setCustomizeOpen(true)}
            >
              Customize
            </Button>
          </Empty>
        </div>
      ) : (
        <div style={STACK}>
          {render(top)}
          {(main.length > 0 || side.length > 0) && (
            // Two columns from lg; one alone takes the full width
            <Row gutter={GUTTER.outer}>
              {main.length > 0 && (
                <Col xs={24} lg={side.length ? 16 : 24}>
                  <div style={STACK}>{render(main)}</div>
                </Col>
              )}
              {side.length > 0 && (
                <Col xs={24} lg={main.length ? 8 : 24}>
                  <div style={STACK}>{render(side)}</div>
                </Col>
              )}
            </Row>
          )}
          {render(bottom)}
        </div>
      )}

      <CustomizeDrawer
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        layout={layout}
        onToggle={(id, visible) => updateLayout(setVisible(layout, id, visible))}
        onMove={(id, dir) => updateLayout(moveSection(layout, id, dir))}
        onReset={() => updateLayout(DEFAULT_LAYOUT)}
        theme={theme}
      />
    </>
  )
}
