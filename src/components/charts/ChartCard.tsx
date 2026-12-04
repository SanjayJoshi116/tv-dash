import type { ReactNode } from 'react'
import { Card, Empty, Typography } from 'antd'
import { FONT, cardStyle } from '../../constants/layout'
import { useFirstChartMark } from '../../hooks/useFirstChartMark'
import type { Theme } from '../../types/theme'

const { Text } = Typography

// "No data" in place of a chart, at the chart's height so the card doesn't jump
export function ChartEmpty({ text, height }: { text: string; height: number }) {
  return (
    <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={text} />
    </div>
  )
}

interface Props {
  title: string
  theme: Theme
  // Short secondary line in the header (what the chart measures)
  subtitle?: string | undefined
  // Header actions (per-chart buttons)
  extra?: ReactNode
  empty: boolean
  emptyText: string
  // The chart's height — the empty state takes the same
  height: number
  children: ReactNode
}

// One Statistics chart card: title, optional subtitle / actions, the chart or its empty state
export function ChartCard({
  title,
  theme,
  subtitle,
  extra,
  empty,
  emptyText,
  height,
  children,
}: Props) {
  // Only a card showing its chart counts as the first chart
  useFirstChartMark(!empty)
  const header =
    subtitle || extra ? (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        {subtitle && (
          <Text type="secondary" style={{ fontSize: FONT.caption }}>
            {subtitle}
          </Text>
        )}
        {extra}
      </span>
    ) : undefined
  return (
    <Card title={title} size="small" style={cardStyle(theme)} extra={header}>
      {empty ? <ChartEmpty text={emptyText} height={height} /> : children}
    </Card>
  )
}
