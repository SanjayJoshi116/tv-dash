import { Col, Row } from 'antd'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { useBreakpoints } from '../../hooks/useBreakpoints'
import { SECTION_STACK as STACK, SPACING, GUTTER } from '../../constants/layout'
import { sectionLimit } from '../../pages/dashboard/sections'
import {
  SkeletonBox,
  SkeletonCard,
  SkeletonFrame,
  SkeletonLine,
  StatTileSkeleton,
} from './SkeletonFrame'

// The default Dashboard layout: Customize button, stat row, picker button, Milestones, then the
// main (Highlights / Continue Watching / Recently Watched) and side (Insights / tabs / Not Started)
// columns, Explore. A customized layout still loads behind this one — it's only the first paint.
export function DashboardSkeleton() {
  const active = !usePrefersReducedMotion()
  // Two tiles a row on a phone: the compact tile, like the page
  const narrow = useBreakpoints().xs === true
  const sectionTitle = <SkeletonLine active={active} width={160} height={20} />
  return (
    <SkeletonFrame label="Loading dashboard…">
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: SPACING.md }}>
        <SkeletonBox active={active} height={24} width={100} />
      </div>
      <div style={STACK}>
        <Row gutter={GUTTER.outer}>
          {Array.from({ length: 5 }, (_, i) => (
            <Col key={i} flex="1 1 180px">
              <StatTileSkeleton compact={narrow} />
            </Col>
          ))}
        </Row>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: -8 }}>
          <SkeletonBox active={active} height={32} width={190} />
        </div>
        <SkeletonCard title>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: SPACING.md }}>
            {Array.from({ length: 5 }, (_, i) => (
              <div
                key={i}
                style={{
                  flex: '1 1 170px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: SPACING.sm,
                }}
              >
                <SkeletonLine active={active} width="70%" height={12} />
                <SkeletonLine active={active} width="50%" />
                <SkeletonLine active={active} width="100%" height={6} />
              </div>
            ))}
          </div>
        </SkeletonCard>
        <Row gutter={GUTTER.outer}>
          <Col xs={24} lg={16}>
            <div style={STACK}>
              <div>
                {sectionTitle}
                <Row gutter={GUTTER.inner} style={{ marginTop: SPACING.inner }}>
                  {Array.from({ length: 3 }, (_, i) => (
                    <Col key={i} xs={24} sm={8}>
                      <SkeletonBox active={active} height={112} radius={10} />
                    </Col>
                  ))}
                </Row>
              </div>
              <div>
                {sectionTitle}
                <Row gutter={GUTTER.inner} style={{ marginTop: SPACING.inner }}>
                  {Array.from({ length: 4 }, (_, i) => (
                    <Col key={i} xs={24} md={12}>
                      <SkeletonBox active={active} height={96} radius={10} />
                    </Col>
                  ))}
                </Row>
              </div>
            </div>
          </Col>
          <Col xs={24} lg={8}>
            <div style={STACK}>
              <SkeletonCard title>
                {[90, 75, 85].map((w) => (
                  <div key={w} style={{ marginBottom: SPACING.sm }}>
                    <SkeletonLine active={active} width={`${w}%`} />
                  </div>
                ))}
              </SkeletonCard>
              <SkeletonCard>
                {Array.from({ length: sectionLimit('tabs') }, (_, i) => (
                  <div key={i} style={{ marginBottom: SPACING.sm }}>
                    <SkeletonLine active={active} width="40%" height={12} />
                    <div style={{ marginTop: 4 }}>
                      <SkeletonLine active={active} width="100%" height={8} />
                    </div>
                  </div>
                ))}
              </SkeletonCard>
            </div>
          </Col>
        </Row>
      </div>
    </SkeletonFrame>
  )
}
