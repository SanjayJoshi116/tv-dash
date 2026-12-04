import type { CSSProperties, ReactNode } from 'react'
import { Card, Col, Row, Typography } from 'antd'
import {
  CalendarOutlined,
  ClockCircleOutlined,
  PlayCircleOutlined,
  StarFilled,
  TrophyOutlined,
} from '@ant-design/icons'
import type { TvSeries } from '../../types/series'
import type { Theme } from '../../types/theme'
import { showAccessibleName, showName } from '../../utils/derive'
import { formatDuration, formatRating } from '../../utils/format'
import { FONT, cardStyle, GUTTER, SPACING } from '../../constants/layout'
import { ratingColor, type RatingScale } from '../../constants/colors'
import { HIGHLIGHT_THUMB, ShowRowCard } from './ShowRowCard'

const { Title, Text } = Typography

interface Props {
  topShow: TvSeries | undefined
  topRated: TvSeries | undefined
  newestShow: TvSeries | undefined
  theme: Theme
  ratingScale: RatingScale
}

export function Highlights({ topShow, topRated, newestShow, theme, ratingScale }: Props) {
  const highlights: {
    label: string
    icon: ReactNode
    series: TvSeries | undefined
    detail: (s: TvSeries) => ReactNode
  }[] = [
    {
      label: 'Most Watched',
      icon: <PlayCircleOutlined />,
      series: topShow && topShow.totalRuntimeWatched > 0 ? topShow : undefined,
      detail: (s) => (
        <Text type="secondary" style={{ fontSize: FONT.small }}>
          <ClockCircleOutlined /> {formatDuration(s.totalRuntimeWatched)} watched
        </Text>
      ),
    },
    {
      label: 'Top Rated',
      icon: <StarFilled />,
      series: topRated,
      detail: (s) =>
        s.voteAverage != null && (
          <Text
            style={{ fontSize: FONT.small, color: ratingColor(s.voteAverage, theme, ratingScale) }}
          >
            <StarFilled style={{ fontSize: FONT.caption }} /> {formatRating(s.voteAverage)} rating
          </Text>
        ),
    },
    {
      label: 'Newest Release',
      icon: <CalendarOutlined />,
      series: newestShow,
      detail: (s) => (
        <Text type="secondary" style={{ fontSize: FONT.small }}>
          <CalendarOutlined /> {s.firstAirYear ?? '–'}
        </Text>
      ),
    },
  ]

  const highlightStyle: CSSProperties = {
    ...cardStyle(theme),
    borderTop: `3px solid ${theme.token.colorPrimary}`,
    height: '100%',
  }
  const highlightHeader = (icon: ReactNode, label: string) => (
    <Text
      type="secondary"
      style={{
        fontSize: FONT.caption,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        marginBottom: SPACING.inner,
      }}
    >
      {icon}
      {label}
    </Text>
  )

  return (
    <div>
      <Title level={5} style={{ marginBottom: SPACING.inner }}>
        <TrophyOutlined style={{ marginRight: 6 }} />
        Highlights
      </Title>
      <Row gutter={GUTTER.inner}>
        {highlights.map(({ label, icon, series, detail }) => (
          <Col key={label} xs={24} sm={8}>
            {series ? (
              <ShowRowCard
                series={series}
                bg={theme.posterFallbackBg}
                thumb={HIGHLIGHT_THUMB}
                header={highlightHeader(icon, label)}
                ariaLabel={`${label}: ${showAccessibleName(series)}`}
                style={highlightStyle}
                padding={14}
              >
                <Text
                  strong
                  ellipsis
                  style={{ display: 'block', fontSize: FONT.emphasis, marginBottom: 4 }}
                >
                  {showName(series)}
                </Text>
                {detail(series)}
              </ShowRowCard>
            ) : (
              <Card size="small" style={highlightStyle} styles={{ body: { padding: 14 } }}>
                {highlightHeader(icon, label)}
                <Text type="secondary">No data</Text>
              </Card>
            )}
          </Col>
        ))}
      </Row>
    </div>
  )
}
