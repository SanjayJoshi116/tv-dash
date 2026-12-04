import type { CSSProperties, ReactNode } from 'react'
import { FONT } from '../../constants/layout'

// Tooltip line on drillable charts only (non-drillable ones never get it)
export const DRILL_HINT = 'Click to view shows'
export const SHOW_HINT = 'Click to open the show'
export const hintStyle: CSSProperties = {
  display: 'block',
  fontSize: FONT.caption,
  opacity: 0.75,
  fontWeight: 400,
}
// labelFormatter for drillable cartesian charts: label, then the hint (a span — the label is a <p>)
const drillLabel = (hint: string) =>
  function DrillLabel(label: ReactNode) {
    return (
      <>
        {label}
        <span style={hintStyle}>{hint}</span>
      </>
    )
  }
export const listLabel = drillLabel(DRILL_HINT)
export const showLabel = drillLabel(SHOW_HINT)
export const pointer: CSSProperties = { cursor: 'pointer' }
