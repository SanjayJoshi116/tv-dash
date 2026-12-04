import { memo, useMemo, type ComponentProps } from 'react'
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CrownOutlined,
  FieldTimeOutlined,
  FireOutlined,
  HourglassOutlined,
  PlayCircleOutlined,
  StarOutlined,
  TagsOutlined,
  TrophyOutlined,
  VideoCameraOutlined,
  WifiOutlined,
} from '@ant-design/icons'
import type { TvData } from '../types/series'
import {
  avgEpisodeRuntime,
  avgRating,
  completionRate,
  maxBy,
  networkDistribution,
  showName,
  topGenreByWatchTime,
  totalEpisodesWatched,
  totalHoursWatched,
  totalMinutesWatched,
  totalYearsWatched,
  uniqueGenres,
} from '../utils/derive'
import { formatCount, formatRating } from '../utils/format'
import { type Scope } from '../utils/showFilters'
import { getTvIndex } from '../utils/tvIndex'
import { showsLink } from '../utils/showsLink'
import { SECTION_GAP, SPACING, STATS_BAR_COLUMNS, cardShadow } from '../constants/layout'
import { STATS_TILE_INFO } from '../constants/labels'
import { ratingColor, completionColor, type RatingScale } from '../constants/colors'
import { StatCard } from './StatCard'
import { useTheme } from '../ThemeContext'
import { useResponsiveColumns } from '../hooks/useBreakpoints'
import { showPath } from '../routes/paths'

interface Props {
  data: TvData
  // Active Statistics scope (undefined = whole library) — list links keep it, like chart drill-down
  scope?: Scope | undefined
  // Rating cutoffs in effect (the page's useRatingScale() — the whole library's, not `data`'s)
  ratingScale: RatingScale
}

// StatCard's own props (the bar adds shadow / compact) + a React key
type Tile = Omit<ComponentProps<typeof StatCard>, 'shadow' | 'compact'> & { key: string }

export const StatsBar = memo(function StatsBar({ data, scope, ratingScale }: Props) {
  const cols = useResponsiveColumns(STATS_BAR_COLUMNS)
  const theme = useTheme()

  const stats = useMemo(() => {
    let completed = 0
    let notStarted = 0
    for (const { progressState: p } of getTvIndex(data).views) {
      if (p === 'completed') completed++
      else if (p === 'notStarted') notStarted++
    }
    return {
      totalEpisodes: totalEpisodesWatched(data),
      topNetwork: networkDistribution(data, 1)[0]?.key ?? '–',
      // Hours via totalHoursWatched (rounds the raw sum once) so it matches the Dashboard
      hours: totalHoursWatched(data),
      minutes: totalMinutesWatched(data),
      years: totalYearsWatched(data),
      rating: avgRating(data),
      genres: uniqueGenres(data).length,
      completion: completionRate(data),
      topGenre: topGenreByWatchTime(data),
      completed,
      notStarted,
      runtime: avgEpisodeRuntime(data),
      mostWatched: maxBy(data, (s) => s.totalRuntimeWatched),
    }
  }, [data])

  const shadow = cardShadow(theme)
  const { chartColors } = theme
  // A progress tile links only when its list is exactly what it counts: something to list, and no
  // other progress already in the scope (showsLink replaces the scope's progress with the tile's)
  const progressLink = (progress: 'completed' | 'notStarted', count: number) =>
    count > 0 && (!scope || scope.progress === 'all' || scope.progress === progress)
      ? showsLink({ progress }, scope)
      : undefined
  const most =
    stats.mostWatched && stats.mostWatched.totalRuntimeWatched > 0 ? stats.mostWatched : undefined

  const cards: Tile[] = [
    {
      key: 'shows-watched',
      title: 'Shows Watched',
      value: data.length,
      prefix: <VideoCameraOutlined />,
      color: chartColors[0],
    },
    {
      key: 'avg-rating',
      title: 'Avg Rating',
      value: formatRating(stats.rating),
      prefix: <StarOutlined />,
      suffix: '/ 10',
      color: ratingColor(stats.rating, theme, ratingScale) ?? theme.chartText,
      info: STATS_TILE_INFO.avgRating,
    },
    {
      key: 'unique-genres',
      title: 'Unique Genres',
      value: stats.genres,
      prefix: <TagsOutlined />,
      color: chartColors[1],
    },
    {
      key: 'completion-rate',
      title: 'Completion Rate',
      value: stats.completion,
      prefix: <TrophyOutlined />,
      suffix: '%',
      color: completionColor(stats.completion, theme),
      info: STATS_TILE_INFO.completion,
    },
    {
      key: 'episodes-watched',
      title: 'Episodes Watched',
      value: stats.totalEpisodes,
      prefix: <PlayCircleOutlined />,
      color: chartColors[2],
    },
    {
      key: 'top-genre',
      title: 'Top Genre',
      value: stats.topGenre,
      prefix: <FireOutlined />,
      color: chartColors[3],
      info: STATS_TILE_INFO.topGenre,
      to: showsLink({ genre: stats.topGenre }, scope),
    },
    {
      key: 'top-network',
      title: 'Top Network',
      value: stats.topNetwork,
      prefix: <WifiOutlined />,
      color: chartColors[4],
      to: showsLink({ network: stats.topNetwork }, scope),
    },
    {
      key: 'hours-watched',
      title: 'Hours Watched',
      value: stats.hours,
      prefix: <ClockCircleOutlined />,
      suffix: 'h',
      color: chartColors[5],
      info: STATS_TILE_INFO.hours,
      hover: `${formatCount(stats.hours)} h · ${formatCount(stats.minutes)} min · ${stats.years.toFixed(2)} years`,
    },
    {
      key: 'completed',
      title: 'Completed Shows',
      value: stats.completed,
      prefix: <CheckCircleOutlined />,
      color: chartColors[6],
      to: progressLink('completed', stats.completed),
    },
    {
      key: 'not-started',
      title: 'Not Started',
      value: stats.notStarted,
      prefix: <HourglassOutlined />,
      color: chartColors[7],
      to: progressLink('notStarted', stats.notStarted),
    },
    {
      key: 'avg-runtime',
      title: 'Avg Episode Runtime',
      value: stats.runtime ?? '–',
      prefix: <FieldTimeOutlined />,
      suffix: stats.runtime != null ? 'min' : undefined,
      color: chartColors[8],
      info: STATS_TILE_INFO.runtime,
    },
    {
      key: 'most-watched',
      title: 'Most-Watched Show',
      value: most ? showName(most) : '–',
      prefix: <CrownOutlined />,
      color: chartColors[9],
      // Integer id from the parser — the documented /shows/<id> link
      to: most ? showPath(most.tvId) : undefined,
      toLabel: 'open show',
    },
  ]

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gap: SPACING.lg,
        marginBottom: SECTION_GAP,
      }}
    >
      {cards.map(({ key, ...card }) => (
        <StatCard key={key} {...card} shadow={shadow} compact />
      ))}
    </div>
  )
})
