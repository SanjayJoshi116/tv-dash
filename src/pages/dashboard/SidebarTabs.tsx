import { memo, type ReactNode } from 'react'
import type { To } from 'react-router-dom'
import { Card, Progress, Tabs, Typography } from 'antd'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChartOutlined, StarOutlined, TagsOutlined } from '@ant-design/icons'
import { BUCKET_KEYS, type Bucket } from '../../types/series'
import type { Theme } from '../../types/theme'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { FONT, cardStyle } from '../../constants/layout'
import { themeStatusColor } from '../../antdTheme'
import { statusIcon } from '../../components/StatusTag'
import { showsLink } from '../../utils/showsLink'
import { FilterLink } from '../../components/FilterLink'
import { numberTooltip, tooltipProps } from '../../components/charts/tooltipProps'
import { useFirstChartMark } from '../../hooks/useFirstChartMark'
import { countLabel } from '../../utils/format'
import { TIMING } from '../../constants/motion'
import { paletteAt } from '../../utils/color'

const { Text } = Typography

interface Props {
  topGenres: Bucket<string>[]
  statuses: Bucket<string>[]
  ratingDist: Bucket<string>[]
  theme: Theme
}

// The Ratings tab's chart (rendered only once that tab is opened — antd renders panes lazily)
function RatingsChart({
  ratingDist,
  theme,
  reducedMotion,
}: Pick<Props, 'ratingDist' | 'theme'> & { reducedMotion: boolean }) {
  useFirstChartMark()
  return (
    <ResponsiveContainer width="100%" height={180} debounce={TIMING.chartResizeDebounce}>
      <BarChart data={ratingDist} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={theme.chartGrid} />
        <XAxis dataKey={BUCKET_KEYS.key} tick={{ fill: theme.chartText, fontSize: FONT.caption }} />
        <YAxis tick={{ fill: theme.chartText, fontSize: FONT.caption }} allowDecimals={false} />
        <Tooltip
          {...tooltipProps(theme)}
          formatter={numberTooltip((v) => [countLabel(v, ['show', 'shows']), 'Count'])}
        />
        <Bar
          isAnimationActive={!reducedMotion}
          dataKey={BUCKET_KEYS.value}
          name="Shows"
          fill={theme.token.colorPrimary}
          radius={[3, 3, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}

// Top Genres / Watch Status / Ratings — tabbed, keeps the sidebar height in check. memo: the
// Continue Watching order toggle re-renders the page; this (and its chart) doesn't need to follow.
export const SidebarTabs = memo(function SidebarTabs({
  topGenres,
  statuses,
  ratingDist,
  theme,
}: Props) {
  const reducedMotion = usePrefersReducedMotion()
  const genreMax = topGenres[0]?.value ?? 1
  const statusTotal = statuses.reduce((s, d) => s + d.value, 0)

  // `link` (from showsLink): the whole row — name, count, bar — is one link, a big hit area on mobile
  const renderBar = (
    name: string,
    value: number,
    percent: number,
    strokeColor: string,
    link: { to: To; label: string },
    icon?: ReactNode
  ) => (
    <div key={name} style={{ marginBottom: 8 }}>
      <FilterLink to={link.to} ariaLabel={link.label} block>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
          <Text style={{ fontSize: FONT.body }}>
            {icon}
            {name}
          </Text>
          <Text type="secondary" style={{ fontSize: FONT.small }}>
            {value}
          </Text>
        </div>
        <Progress percent={percent} showInfo={false} size="small" strokeColor={strokeColor} />
      </FilterLink>
    </div>
  )

  return (
    <Card size="small" style={cardStyle(theme)} styles={{ body: { paddingTop: 0 } }}>
      <Tabs
        size="small"
        items={[
          {
            key: 'genres',
            label: (
              <>
                <TagsOutlined style={{ marginRight: 6 }} />
                Top Genres
              </>
            ),
            children: topGenres.map(({ key: name, value }) =>
              renderBar(
                name,
                value,
                Math.round((value / genreMax) * 100),
                theme.token.colorPrimary,
                {
                  to: showsLink({ genre: name }),
                  label: `${countLabel(value, ['show', 'shows'])} in genre ${name}`,
                }
              )
            ),
          },
          {
            key: 'status',
            label: (
              <>
                <BarChartOutlined style={{ marginRight: 6 }} />
                Watch Status
              </>
            ),
            children: statuses.map(({ key: name, value }, i) =>
              renderBar(
                name,
                value,
                Math.round((value / statusTotal) * 100),
                themeStatusColor(theme, name, paletteAt(theme.chartColors, i)),
                {
                  to: showsLink({ status: name }),
                  label: `${countLabel(value, ['show', 'shows'])} with status ${name}`,
                },
                statusIcon(name, { marginRight: 6 })
              )
            ),
          },
          {
            key: 'ratings',
            label: (
              <>
                <StarOutlined style={{ marginRight: 6 }} />
                Ratings
              </>
            ),
            children: (
              <RatingsChart ratingDist={ratingDist} theme={theme} reducedMotion={reducedMotion} />
            ),
          },
        ]}
      />
    </Card>
  )
})
