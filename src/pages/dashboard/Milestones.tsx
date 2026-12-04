import type { ReactNode } from 'react'
import { Card, Progress, Typography } from 'antd'
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CompassOutlined,
  PlayCircleOutlined,
  TrophyFilled,
  TrophyOutlined,
  VideoCameraOutlined,
} from '@ant-design/icons'
import type { Theme } from '../../types/theme'
import { FONT, SPACING, cardStyle } from '../../constants/layout'
import {
  formatMilestone,
  milestonePercent,
  type MilestoneProgress,
  type MilestoneTrackId,
} from '../../utils/milestones'
import { formatCount } from '../../utils/format'

const { Text } = Typography

// A new track without an icon fails to compile
const TRACK_ICONS: Record<MilestoneTrackId, ReactNode> = {
  shows: <VideoCameraOutlined />,
  hours: <ClockCircleOutlined />,
  completed: <CheckCircleOutlined />,
  episodes: <PlayCircleOutlined />,
  genres: <CompassOutlined />,
}

interface Props {
  milestones: MilestoneProgress[]
  theme: Theme
}

// One tile per track: the highest earned badge and / or the next milestone with progress
export function Milestones({ milestones, theme }: Props) {
  return (
    <Card
      id="milestones"
      size="small"
      title={
        <>
          <TrophyOutlined style={{ marginRight: 8 }} />
          Milestones
        </>
      }
      style={cardStyle(theme)}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: SPACING.md }}>
        {milestones.map(({ track, value, earned, next }) => (
          <div
            key={track.id}
            id={`milestone-${track.id}`}
            style={{
              flex: '1 1 170px',
              minWidth: 0,
              padding: `${SPACING.sm}px ${SPACING.md}px`,
              border: `1px solid ${theme.borderColor}`,
              borderRadius: 8,
              display: 'flex',
              flexDirection: 'column',
              gap: SPACING.xs,
            }}
          >
            <Text type="secondary" style={{ fontSize: FONT.small }}>
              <span style={{ marginRight: 6 }}>{TRACK_ICONS[track.id]}</span>
              {track.label}
            </Text>
            {earned != null && (
              <Text strong className="milestone-badge">
                <TrophyFilled style={{ color: theme.star, marginRight: 6 }} />
                {formatMilestone(earned, track.unit)}
              </Text>
            )}
            {next != null && (
              <div className="milestone-next">
                <Text style={{ fontSize: FONT.small }}>
                  {formatCount(value)} / {formatMilestone(next, track.unit)}
                </Text>
                <Progress
                  percent={milestonePercent(value, next)}
                  showInfo={false}
                  size="small"
                  strokeColor={theme.token.colorPrimary}
                  aria-label={`${track.label}: ${formatCount(value)} of ${formatCount(next)} toward the next milestone`}
                  style={{ margin: 0 }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </Card>
  )
}
