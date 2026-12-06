import type { ReactNode } from 'react'
import { Divider, Typography } from 'antd'
import type { TvSeries } from '../../types/series'
import type { Theme } from '../../types/theme'
import { showName } from '../../utils/derive'
import { PosterThumb } from '../../components/PosterThumb'
import { ShowLink } from '../../components/ShowLink'
import { FONT, SPACING } from '../../constants/layout'

const { Text } = Typography

interface Props {
  series: TvSeries
  theme: Theme
  ariaLabel: string
  // The small secondary line under the name
  children: ReactNode
  // Not the first row: a divider above it
  divided: boolean
}

// One row of a compact Dashboard show list (Not Started, Favorites): thumbnail, name, a secondary line
export function CompactShowRow({ series, theme, ariaLabel, children, divided }: Props) {
  return (
    <div>
      {divided && <Divider style={{ margin: '8px 0' }} />}
      <ShowLink
        tvId={series.tvId}
        ariaLabel={ariaLabel}
        style={{ display: 'flex', alignItems: 'center', gap: SPACING.inner }}
      >
        <PosterThumb
          series={series}
          width={36}
          height={54}
          iconSize={14}
          bg={theme.posterFallbackBg}
          morph
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <Text strong ellipsis style={{ display: 'block', fontSize: FONT.body }}>
            {showName(series)}
          </Text>
          <Text type="secondary" style={{ fontSize: FONT.caption }}>
            {children}
          </Text>
        </div>
      </ShowLink>
    </div>
  )
}
