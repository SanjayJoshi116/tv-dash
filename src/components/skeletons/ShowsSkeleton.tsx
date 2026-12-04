import { Col, Row } from 'antd'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { SECTION_GAP, SHOW_GRID_COLUMNS, SPACING, GUTTER } from '../../constants/layout'
import { SkeletonBox, SkeletonCard, SkeletonFrame, SkeletonLine } from './SkeletonFrame'
import { useResponsiveColumns } from '../../hooks/useBreakpoints'

// FilterBar card + view switch + the poster grid with ShowGrid's column count (two rows)
export function ShowsSkeleton() {
  const active = !usePrefersReducedMotion()
  const columns = useResponsiveColumns(SHOW_GRID_COLUMNS)
  const field = <SkeletonBox active={active} height={32} />
  return (
    <SkeletonFrame label="Loading shows…">
      <SkeletonCard style={{ marginBottom: SECTION_GAP }}>
        {/* Same columns as FilterBar's main row */}
        <Row gutter={GUTTER.outer}>
          <Col xs={24} sm={12} xxl={6}>
            {field}
          </Col>
          <Col xs={24} sm={12} xxl={6}>
            {field}
          </Col>
          <Col xs={24} sm={8} xxl={4}>
            {field}
          </Col>
          <Col xs={24} sm={8} xxl={4}>
            {field}
          </Col>
          <Col xs={24} sm={8} xxl={4}>
            {field}
          </Col>
        </Row>
        <div style={{ marginTop: SPACING.lg }}>
          <SkeletonLine active={active} width={180} />
        </div>
      </SkeletonCard>
      <div
        style={{ display: 'flex', justifyContent: 'flex-end', marginTop: -12, marginBottom: 12 }}
      >
        <SkeletonBox active={active} height={32} width={130} />
      </div>
      <div
        id="shows-skeleton-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${columns}, 1fr)`,
          gap: SPACING.lg,
          paddingBottom: SPACING.lg,
        }}
      >
        {Array.from({ length: columns * 2 }, (_, i) => (
          <SkeletonCard key={i} style={{ overflow: 'hidden' }}>
            <SkeletonBox
              active={active}
              height="auto"
              radius={6}
              style={{ aspectRatio: '2 / 3' }}
            />
            <div
              style={{ marginTop: SPACING.sm, display: 'flex', flexDirection: 'column', gap: 6 }}
            >
              <SkeletonLine active={active} width="80%" />
              <SkeletonLine active={active} width="50%" height={12} />
            </div>
          </SkeletonCard>
        ))}
      </div>
    </SkeletonFrame>
  )
}
