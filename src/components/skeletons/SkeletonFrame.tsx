import type { CSSProperties, ReactNode } from 'react'
import { Card, Skeleton } from 'antd'
import { useTheme } from '../../ThemeContext'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { VISUALLY_HIDDEN, cardStyle } from '../../constants/layout'

// Shared pieces of the page skeletons. They render before the page chunk (route HydrateFallback),
// so they live in the main bundle and use only antd pieces already there. Shapes are antd
// Skeleton elements, colored by ConfigProvider — no hardcoded greys.

// The busy region: announced as "Loading…", its shapes hidden from assistive tech
export function SkeletonFrame({
  label = 'Loading…',
  children,
}: {
  label?: string
  children: ReactNode
}) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="page-skeleton">
      <span style={VISUALLY_HIDDEN}>{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  )
}

interface BoxProps {
  active: boolean
  height: number | string
  // Omitted = full width
  width?: number | string
  radius?: number
  style?: CSSProperties
}

// A solid placeholder block (Skeleton.Button styled to any size)
export function SkeletonBox({ active, height, width, radius = 6, style }: BoxProps) {
  return (
    <Skeleton.Button
      active={active}
      block={width == null}
      style={{ height, width, minWidth: 0, borderRadius: radius, ...style }}
    />
  )
}

// One text line
export const SkeletonLine = ({
  active,
  width = '60%',
  height = 14,
}: {
  active: boolean
  width?: number | string
  height?: number
}) => <SkeletonBox active={active} height={height} width={width} radius={4} />

// A Card like the pages' (same radius / shadow), with an optional title placeholder
export function SkeletonCard({
  title,
  children,
  style,
}: {
  title?: boolean
  children: ReactNode
  style?: CSSProperties
}) {
  const theme = useTheme()
  const active = !usePrefersReducedMotion()
  return (
    <Card
      size="small"
      title={title ? <SkeletonLine active={active} width={120} /> : undefined}
      style={{ ...cardStyle(theme), ...style }}
    >
      {children}
    </Card>
  )
}

// A StatCard-shaped tile: icon badge + title + value (compact = the smaller Show Detail / Statistics tile)
export function StatTileSkeleton({ compact }: { compact?: boolean }) {
  const active = !usePrefersReducedMotion()
  const badge = compact ? 36 : 40
  return (
    <SkeletonCard style={{ height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <SkeletonBox active={active} height={badge} width={badge} radius={compact ? 8 : 10} />
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SkeletonLine active={active} width="55%" height={14} />
          <SkeletonLine active={active} width="40%" height={compact ? 24 : 30} />
        </div>
      </div>
    </SkeletonCard>
  )
}
