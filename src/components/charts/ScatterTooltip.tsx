import { memo, type CSSProperties } from 'react'
import { SHOW_HINT, hintStyle } from './chartHints'
import { formatRating } from '../../utils/derive'

// Custom content for the Rating vs Popularity tooltip. A module-level component so Recharts always
// gets the same component type — no remount (and tooltip flicker) on every render.
interface ScatterPayload {
  payload: { x: number; y: number; name: string; tvId: number }
}
interface Props {
  payload?: ScatterPayload[]
  style?: CSSProperties
}
export const ScatterTooltipContent = memo(function ScatterTooltipContent({ payload, style }: Props) {
  if (!payload?.length) return null
  const d = payload[0].payload
  return (
    <div style={style}>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{d.name}</div>
      <div>Rating: {formatRating(d.x)}</div>
      <div>Popularity: {Math.round(d.y)}</div>
      <span style={hintStyle}>{SHOW_HINT}</span>
    </div>
  )
})
