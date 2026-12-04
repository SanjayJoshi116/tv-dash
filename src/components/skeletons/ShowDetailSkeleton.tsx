import { Col, Row } from 'antd'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { SECTION_GAP, SPACING, GUTTER } from '../../constants/layout'
import {
  SkeletonBox,
  SkeletonCard,
  SkeletonFrame,
  SkeletonLine,
  StatTileSkeleton,
} from './SkeletonFrame'
import { useBreakpoints } from '../../hooks/useBreakpoints'
import { heroLayout } from '../../pages/showDetail/heroLayout'

// Back / Open on TMDB row, hero (poster + title, tags, overview, 4 stat tiles), Show Details /
// Watch History cards
export function ShowDetailSkeleton() {
  const active = !usePrefersReducedMotion()
  const { direction, posterWidth } = heroLayout(useBreakpoints())
  return (
    <SkeletonFrame label="Loading show…">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: SPACING.sm,
          marginBottom: SECTION_GAP / 2,
        }}
      >
        <SkeletonBox active={active} height={32} width={84} />
        <SkeletonBox active={active} height={32} width={140} />
      </div>
      <div
        style={{
          display: 'flex',
          gap: SPACING.xl,
          marginBottom: SECTION_GAP,
          flexDirection: direction,
          alignItems: 'flex-start',
          // Same box as the (possibly poster-tinted) hero
          padding: SPACING.md,
          borderRadius: 12,
          border: '1px solid transparent',
        }}
      >
        <div id="show-skeleton-poster" style={{ width: posterWidth, maxWidth: 280, flexShrink: 0 }}>
          <SkeletonBox active={active} height="auto" radius={12} style={{ aspectRatio: '2 / 3' }} />
        </div>
        <div
          style={{
            flex: 1,
            minWidth: 0,
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: SPACING.md,
          }}
        >
          <SkeletonLine active={active} width="55%" height={32} />
          <div style={{ display: 'flex', gap: SPACING.sm }}>
            {[70, 90, 60].map((w) => (
              <SkeletonBox key={w} active={active} height={22} width={w} radius={4} />
            ))}
          </div>
          {[100, 95, 70].map((w) => (
            <SkeletonLine key={w} active={active} width={`${w}%`} />
          ))}
          <Row gutter={GUTTER.outer}>
            {Array.from({ length: 4 }, (_, i) => (
              <Col key={i} xs={12} xl={6}>
                <StatTileSkeleton compact />
              </Col>
            ))}
          </Row>
        </div>
      </div>
      <Row gutter={GUTTER.outer}>
        {[0, 1].map((i) => (
          <Col key={i} xs={24} md={12}>
            <SkeletonCard title>
              {Array.from({ length: 6 }, (_, j) => (
                <div key={j} style={{ marginBottom: SPACING.sm }}>
                  <SkeletonLine active={active} width={`${60 + ((i + j) % 3) * 15}%`} />
                </div>
              ))}
            </SkeletonCard>
          </Col>
        ))}
      </Row>
      {/* "Your take" (PersonalCard), full width under the two cards */}
      <div style={{ marginTop: SECTION_GAP }}>
        <SkeletonCard title>
          {[40, 90].map((w) => (
            <div key={w} style={{ marginBottom: SPACING.sm }}>
              <SkeletonLine active={active} width={`${w}%`} />
            </div>
          ))}
        </SkeletonCard>
      </div>
    </SkeletonFrame>
  )
}
