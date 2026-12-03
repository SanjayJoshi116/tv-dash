import { StarFilled } from '@ant-design/icons'
import type { Theme } from '../themes'
import { ratingTierColors } from '../constants/colors'
import { formatRating } from '../utils/format'
import { FONT } from '../constants/layout'

// The tier-colored rating badge (Show cards, Shows table, watch picker): the tier's fill as
// background, its onFill as text. Known ratings only — each caller picks its own unknown fallback.
export function RatingBadge({ value, theme }: { value: number; theme: Theme }) {
  const { fill, onFill } = ratingTierColors(value, theme)!
  return (
    <span style={{ background: fill, color: onFill, borderRadius: 4, padding: '2px 6px', fontSize: FONT.small, fontWeight: 700, whiteSpace: 'nowrap' }}>
      <StarFilled style={{ marginRight: 3 }} />{formatRating(value)}
    </span>
  )
}
