import { memo, type CSSProperties } from 'react'
import type { TvId } from '../../types/series'
import { SHOW_HINT, hintStyle } from './chartHints'
import { formatRating } from '../../utils/format'

// Custom content for the Rating vs Popularity tooltip. A module-level component so Recharts always
// gets the same component type — no remount (and tooltip flicker) on every render.
interface ScatterPayload {
  payload: { x: number; y: number; name: string; tvId: TvId }
}
interface Props {
  payload?: ScatterPayload[]
  style?: CSSProperties
}
type Point = ScatterPayload['payload']

// The shared body: show name, two value lines, the click hint
function PointTooltip({
  payload,
  style,
  lines,
}: Props & { lines: (d: Point) => [string, string][] }) {
  const d = payload?.[0]?.payload
  if (!d) return null
  return (
    <div style={style}>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{d.name}</div>
      {lines(d).map(([label, value]) => (
        <div key={label}>
          {label}: {value}
        </div>
      ))}
      <span style={hintStyle}>{SHOW_HINT}</span>
    </div>
  )
}

const ratingPopularity = (d: Point): [string, string][] => [
  ['Rating', formatRating(d.x)],
  ['Popularity', String(Math.round(d.y))],
]
// "Your rating vs TMDB": x = TMDB, y = the user's own rating
const mineVsTmdb = (d: Point): [string, string][] => [
  ['You', String(d.y)],
  ['TMDB', formatRating(d.x)],
]

export const ScatterTooltipContent = memo(function ScatterTooltipContent(props: Props) {
  return <PointTooltip {...props} lines={ratingPopularity} />
})

export const MyRatingTooltipContent = memo(function MyRatingTooltipContent(props: Props) {
  return <PointTooltip {...props} lines={mineVsTmdb} />
})
