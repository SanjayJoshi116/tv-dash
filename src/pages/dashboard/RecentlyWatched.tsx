import { Col, Row, Typography } from 'antd'
import { HistoryOutlined, StarFilled } from '@ant-design/icons'
import type { TvData } from '../../types/series'
import type { Theme } from '../../types/theme'
import { showName } from '../../utils/derive'
import { formatRating } from '../../utils/format'
import { ShowRowCard } from './ShowRowCard'
import { FONT, GUTTER, SPACING } from '../../constants/layout'

const { Title, Text } = Typography

interface Props {
  shows: TvData
  theme: Theme
}

export function RecentlyWatched({ shows, theme }: Props) {
  return (
    <div>
      <Title level={5} style={{ marginBottom: SPACING.inner }}>
        <HistoryOutlined style={{ marginRight: 6 }} />
        Recently Watched
      </Title>
      <Row gutter={GUTTER.inner}>
        {shows.map((series) => (
          <Col key={series.tvId} xs={24} sm={8}>
            <ShowRowCard series={series} bg={theme.posterFallbackBg}>
              <Text
                strong
                ellipsis
                style={{ display: 'block', fontSize: FONT.body, marginBottom: 4 }}
              >
                {showName(series)}
              </Text>
              <Text type="secondary" style={{ fontSize: FONT.caption }}>
                {series.firstAirYear ?? '–'}
              </Text>
              {series.voteAverage != null && (
                <Text type="secondary" style={{ fontSize: FONT.caption }}>
                  {' '}
                  · <StarFilled style={{ color: theme.star, fontSize: FONT.micro }} />{' '}
                  {formatRating(series.voteAverage)}
                </Text>
              )}
              <Text
                type="secondary"
                style={{ display: 'block', fontSize: FONT.caption, marginTop: 2 }}
              >
                {series.episodesWatched}/{series.totalEpisodes} eps
              </Text>
            </ShowRowCard>
          </Col>
        ))}
      </Row>
    </div>
  )
}
