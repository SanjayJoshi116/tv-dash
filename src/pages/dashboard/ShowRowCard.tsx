import type { CSSProperties, ReactNode } from 'react'
import { Card } from 'antd'
import type { TvSeries } from '../../types/series'
import { showAccessibleName } from '../../utils/derive'
import { ShowLink } from '../../components/ShowLink'
import { PosterThumb } from '../../components/PosterThumb'
import { SPACING } from '../../constants/layout'

interface ShowRowCardProps {
  series: TvSeries
  bg: string
  children: ReactNode
  thumb?: { width: number; height: number; iconSize: number }
  header?: ReactNode
  // Defaults to showAccessibleName; Highlights prefix it with the highlight ("Top Rated: …")
  ariaLabel?: string | undefined
  style?: CSSProperties
  padding?: number
}

const DEFAULT_THUMB = { width: 48, height: 72, iconSize: 18 }
export const HIGHLIGHT_THUMB = { width: 44, height: 66, iconSize: 16 }

// The Dashboard's show card (Highlights, Continue Watching, Recently Watched): a ShowLink around a Card
export function ShowRowCard({
  series,
  bg,
  children,
  thumb = DEFAULT_THUMB,
  header,
  ariaLabel,
  style,
  padding = 10,
}: ShowRowCardProps) {
  return (
    <ShowLink
      tvId={series.tvId}
      ariaLabel={ariaLabel ?? showAccessibleName(series)}
      style={{ height: style?.height }}
    >
      <Card hoverable size="small" {...(style ? { style } : {})} styles={{ body: { padding } }}>
        {header}
        <div style={{ display: 'flex', gap: SPACING.inner, alignItems: 'center' }}>
          <PosterThumb series={series} {...thumb} bg={bg} morph />
          <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
        </div>
      </Card>
    </ShowLink>
  )
}
