import type { CSSProperties, ReactNode } from 'react'
import { Card, Col, Row, Typography } from 'antd'
import {
  CalendarOutlined,
  ClockCircleOutlined,
  CrownOutlined,
  FieldTimeOutlined,
  PlayCircleOutlined,
  StarFilled,
  TrophyOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons'
import type { TvSeries } from '../../types/series'
import type { Theme } from '../../types/theme'
import { showAccessibleName, showName } from '../../utils/derive'
import { countLabel, formatDuration, formatRating } from '../../utils/format'
import { FONT, cardStyle, GUTTER, SPACING } from '../../constants/layout'
import { ratingColor, type RatingScale } from '../../constants/colors'
import { HIGHLIGHT_THUMB, ShowRowCard } from './ShowRowCard'
import { totalRuntime, type ChosenHighlight, type HighlightId } from './highlightCandidates'

const { Title, Text } = Typography

interface Props {
  highlights: readonly ChosenHighlight[]
  theme: Theme
  ratingScale: RatingScale
}

export function Highlights({ highlights, theme, ratingScale }: Props) {
  const secondary = (children: ReactNode) => (
    <Text type="secondary" style={{ fontSize: FONT.small }}>
      {children}
    </Text>
  )
  const rating = (s: TvSeries, suffix: string) =>
    s.voteAverage != null && (
      <Text style={{ fontSize: FONT.small, color: ratingColor(s.voteAverage, theme, ratingScale) }}>
        <StarFilled style={{ fontSize: FONT.caption }} /> {formatRating(s.voteAverage)} {suffix}
      </Text>
    )
  // Icon + detail line per candidate — Record: a candidate added without one fails to compile
  const view: Record<HighlightId, { icon: ReactNode; detail: (s: TvSeries) => ReactNode }> = {
    mostWatched: {
      icon: <PlayCircleOutlined />,
      detail: (s) =>
        secondary(
          <>
            <ClockCircleOutlined /> {formatDuration(s.totalRuntimeWatched)} watched
          </>
        ),
    },
    topRated: { icon: <StarFilled />, detail: (s) => rating(s, 'rating') },
    newest: {
      icon: <CalendarOutlined />,
      detail: (s) =>
        secondary(
          <>
            <CalendarOutlined /> {s.firstAirYear ?? '–'}
          </>
        ),
    },
    longest: {
      icon: <FieldTimeOutlined />,
      detail: (s) => {
        const minutes = totalRuntime(s)
        return secondary(
          <>
            <ClockCircleOutlined /> {minutes != null ? `${formatDuration(minutes)} in all` : '–'}
          </>
        )
      },
    },
    mostEpisodes: {
      icon: <UnorderedListOutlined />,
      detail: (s) =>
        secondary(
          <>
            <UnorderedListOutlined /> {countLabel(s.totalEpisodes, ['episode', 'episodes'])}
          </>
        ),
    },
    hiddenGem: { icon: <CrownOutlined />, detail: (s) => rating(s, 'rating · hidden gem') },
  }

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
        {highlights.map(({ id, label, series }) => {
          const { icon, detail } = view[id]
          return (
            <Col key={id} xs={24} sm={8}>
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
          )
        })}
      </Row>
    </div>
  )
}
