import { Button, Col, Progress, Row, Segmented, Tag, Typography } from 'antd'
import { PlayCircleOutlined } from '@ant-design/icons'
import type { TvData } from '../../types/series'
import type { Theme } from '../../types/theme'
import { showAccessibleName, showName } from '../../utils/derive'
import { hasNewEpisodes, minutesLeft, progressPercent, progressShare } from '../../utils/progress'
import { formatCount, formatDuration } from '../../utils/format'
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
  // In-progress shows with new episodes among every show the section could list (beyond the
  // limit too) — the header count; 0 = no count
  newCount: number
}

const SMALL_TAG = {
  fontSize: FONT.micro,
  margin: 0,
  lineHeight: '16px',
  paddingInline: 4,
} as const

export function ContinueWatching({ shows, order, onOrderChange, theme, go, newCount }: Props) {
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
          {newCount > 0 && (
            <Text
              id="continue-new-count"
              type="secondary"
              style={{ fontSize: FONT.small, fontWeight: 'normal', marginLeft: 8 }}
            >
              · {formatCount(newCount)} with new episodes
            </Text>
          )}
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
          onClick={() => go(showsLink({ progress: 'inProgress', mine: 'notDropped' }))}
        >
          View all
        </Button>
      </div>
      <Row gutter={GUTTER.inner}>
        {shows.map((series) => {
          // In progress ⇒ the share is known
          const pct = progressPercent(progressShare(series))
          const left = minutesLeft(series)
          const isNew = hasNewEpisodes(series)
          return (
            <Col key={series.tvId} xs={24} sm={12} xl={8}>
              <ShowRowCard
                series={series}
                bg={theme.posterFallbackBg}
                ariaLabel={isNew ? `${showAccessibleName(series)}, new episodes` : undefined}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <Text
                    strong
                    ellipsis
                    style={{ display: 'block', fontSize: FONT.body, flex: 1, minWidth: 0 }}
                  >
                    {showName(series)}
                  </Text>
                  {isNew && (
                    // `processing`: the theme's info color (a ConfigProvider token), apart from
                    // the green Airing tag
                    <Tag color="processing" style={SMALL_TAG}>
                      New episodes
                    </Tag>
                  )}
                  {series.status === 'Returning Series' && (
                    <Tag color={STATUSES['Returning Series'].tag} style={SMALL_TAG}>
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
