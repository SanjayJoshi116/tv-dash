import { Col, Row } from 'antd'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import {
  SECTION_GAP,
  SPACING,
  STATS_BAR_COLUMNS,
  chartHeight,
  GUTTER,
} from '../../constants/layout'
import {
  SkeletonBox,
  SkeletonCard,
  SkeletonFrame,
  SkeletonLine,
  StatTileSkeleton,
} from './SkeletonFrame'
import { useBreakpoints, useResponsiveColumns } from '../../hooks/useBreakpoints'

// Scope bar (card from md, a button below), StatsBar's 12 tiles with its column count, the tab
// strip and one row of chart cards at ChartsSection's chart height
export function StatisticsSkeleton() {
  const active = !usePrefersReducedMotion()
  const screens = useBreakpoints()
  const columns = useResponsiveColumns(STATS_BAR_COLUMNS)
  const height = chartHeight(screens)
  return (
    <SkeletonFrame label="Loading statistics…">
      {screens.md ? (
        <SkeletonCard style={{ marginBottom: SECTION_GAP }}>
          <Row gutter={GUTTER.outer}>
            {Array.from({ length: 4 }, (_, i) => (
              <Col key={i} xs={24} md={12} xl={6}>
                <SkeletonBox active={active} height={32} />
              </Col>
            ))}
          </Row>
        </SkeletonCard>
      ) : (
        <div style={{ marginBottom: SECTION_GAP }}>
          <SkeletonBox active={active} height={32} width={90} />
        </div>
      )}
      {/* Scope summary / Export JSON row (small button height) */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          marginTop: -12,
          marginBottom: SECTION_GAP,
        }}
      >
        <SkeletonBox active={active} height={24} width={110} />
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${columns}, 1fr)`,
          gap: SPACING.lg,
          marginBottom: SECTION_GAP,
        }}
      >
        {Array.from({ length: 12 }, (_, i) => (
          <StatTileSkeleton key={i} compact />
        ))}
      </div>
      <div style={{ display: 'flex', gap: SPACING.xl, marginBottom: SPACING.lg }}>
        {[80, 100, 70, 130].map((w) => (
          <SkeletonLine key={w} active={active} width={w} height={18} />
        ))}
      </div>
      <Row gutter={GUTTER.outer}>
        {[0, 1].map((i) => (
          <Col key={i} xs={24} md={12}>
            <SkeletonCard title>
              <SkeletonBox active={active} height={height} />
            </SkeletonCard>
          </Col>
        ))}
      </Row>
    </SkeletonFrame>
  )
}
