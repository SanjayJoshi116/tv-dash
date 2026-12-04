import { StarFilled } from '@ant-design/icons'
import type { Theme } from '../types/theme'
import { ratingTierColors, type RatingScale } from '../constants/colors'
import { formatRating } from '../utils/format'
import { FONT } from '../constants/layout'

// The tier-colored rating badge (Show cards, Shows table, watch picker): the tier's fill as
// background, its onFill as text. Known ratings only — each caller picks its own unknown fallback.
// `scale`: the cutoffs in effect (the page's useRatingScale())
export function RatingBadge({
  value,
  theme,
  scale,
}: {
  value: number
  theme: Theme
  scale: RatingScale
}) {
  const { fill, onFill } = ratingTierColors(value, theme, scale)
  return (
    <span
      style={{
        background: fill,
        color: onFill,
        borderRadius: 4,
        padding: '2px 6px',
        fontSize: FONT.small,
        fontWeight: 700,
        whiteSpace: 'nowrap',
      }}
    >
      <StarFilled style={{ marginRight: 3 }} />
      {formatRating(value)}
    </span>
  )
}
