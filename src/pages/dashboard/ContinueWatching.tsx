import { Button, Col, Progress, Row, Segmented, Tag, Typography } from 'antd'
import { PlayCircleOutlined } from '@ant-design/icons'
import type { TvData } from '../../types/series'
import type { Theme } from '../../types/theme'
import { showName } from '../../utils/derive'
import { minutesLeft, progressPercent, progressShare } from '../../utils/progress'
import { formatDuration } from '../../utils/format'
import type { ContinueOrder } from '../../utils/showFilters'
import { showsLink } from '../../utils/showsLink'
import { STATUSES } from '../../constants/colors'
import { ShowRowCard } from './ShowRowCard'
import { CONTINUE_ORDER_OPTIONS } from './continueOrder'
import { FONT, GUTTER, SPACING } from '../../constants/layout'
import type { Go } from '../../routes/useGo'

const { Title, Text } = Typography

interface Props {
  // Already filtered, ordered and sliced by the page (the order picks which shows are listed)
  shows: TvData
  order: ContinueOrder
  onOrderChange: (order: ContinueOrder) => void
  theme: Theme
  go: Go
}

export function ContinueWatching({ shows, order, onOrderChange, theme, go }: Props) {
  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: SPACING.inner,
        }}
      >
        <Title level={5} style={{ margin: 0, marginRight: 'auto' }}>
          <PlayCircleOutlined style={{ marginRight: 6 }} />
          Continue Watching
        </Title>
        <Segmented<ContinueOrder>
          size="small"
          aria-label="Continue Watching order"
          options={CONTINUE_ORDER_OPTIONS}
          value={order}
          onChange={onOrderChange}
        />
        <Button
          type="link"
          size="small"
          style={{ padding: 0 }}
          onClick={() => go(showsLink({ progress: 'inProgress' }))}
        >
          View all
        </Button>
      </div>
      <Row gutter={GUTTER.inner}>
        {shows.map((series) => {
          // In progress ⇒ the share is known
          const pct = progressPercent(progressShare(series))
          const left = minutesLeft(series)
          return (
            <Col key={series.tvId} xs={24} sm={12} xl={8}>
              <ShowRowCard series={series} bg={theme.posterFallbackBg}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <Text
                    strong
                    ellipsis
                    style={{ display: 'block', fontSize: FONT.body, flex: 1, minWidth: 0 }}
                  >
                    {showName(series)}
                  </Text>
                  {series.status === 'Returning Series' && (
                    <Tag
                      color={STATUSES['Returning Series'].tag}
                      style={{
                        fontSize: FONT.micro,
                        margin: 0,
                        lineHeight: '16px',
                        padding: '0 4px',
                      }}
                    >
                      {STATUSES['Returning Series'].short}
                    </Tag>
                  )}
                </div>
                <Progress
                  percent={pct}
                  size="small"
                  strokeColor={theme.token.colorPrimary}
                  showInfo={false}
                  style={{ marginBottom: 3 }}
                />
                <Text
                  type="secondary"
                  ellipsis
                  style={{ display: 'block', fontSize: FONT.caption }}
                >
                  {series.episodesWatched}/{series.totalEpisodes} eps · {pct}%
                  {left != null && ` · ${formatDuration(left)} left`}
                </Text>
              </ShowRowCard>
            </Col>
          )
        })}
      </Row>
    </div>
  )
}
