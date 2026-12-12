import { Button, Card, Typography } from 'antd'
import { CheckCircleOutlined, StarFilled } from '@ant-design/icons'
import type { TvData } from '../../types/series'
import type { Theme } from '../../types/theme'
import { showAccessibleName } from '../../utils/derive'
import { formatRating } from '../../utils/format'
import { STATUSES } from '../../constants/colors'
import { themeStatusColor } from '../../antdTheme'
import { FONT, cardStyle } from '../../constants/layout'
import { showsLink } from '../../utils/showsLink'
import { CompactShowRow } from './CompactShowRow'
import type { Go } from '../../routes/useGo'

const { Text } = Typography

interface Props {
  shows: TvData
  theme: Theme
  go: Go
}

// Compact list of unstarted shows, or "All caught up" when there are none
export function NotStartedList({ shows, theme, go }: Props) {
  const baseCard = cardStyle(theme)
  if (shows.length === 0) {
    return (
      <Card size="small" style={baseCard}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            padding: '20px 8px',
          }}
        >
          <CheckCircleOutlined
            style={{
              fontSize: 28,
              color: themeStatusColor(theme, 'Returning Series', STATUSES['Returning Series'].hex),
              marginBottom: 8,
            }}
          />
          <Text strong style={{ fontSize: FONT.body }}>
            All caught up
          </Text>
          <Text type="secondary" style={{ fontSize: FONT.small, marginTop: 2 }}>
            Every show in your list has been started
          </Text>
        </div>
      </Card>
    )
  }

  return (
    <Card
      title="Not Started"
      size="small"
      style={baseCard}
      extra={
        <Button
          type="link"
          size="small"
          style={{ padding: 0 }}
          onClick={() => go(showsLink({ progress: 'notStarted', mine: 'notDropped' }))}
        >
          View all
        </Button>
      }
    >
      {shows.map((series, i) => (
        <CompactShowRow
          key={series.tvId}
          series={series}
          theme={theme}
          ariaLabel={showAccessibleName(series)}
          divided={i > 0}
        >
          {series.firstAirYear ?? '–'}
          {series.voteAverage != null && (
            <>
              {' '}
              · <StarFilled style={{ color: theme.star, fontSize: FONT.micro }} />{' '}
              {formatRating(series.voteAverage)}
            </>
          )}
        </CompactShowRow>
      ))}
    </Card>
  )
}
