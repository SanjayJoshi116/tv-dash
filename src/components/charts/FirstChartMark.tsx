import { useEffect } from 'react'
import { markFirstChart } from '../../utils/loadTiming'

// Rendered next to a chart: records `tvdash:first-chart` (page load → the first chart committed) once
// per page load. Renders nothing.
export function FirstChartMark() {
  useEffect(() => { markFirstChart() }, [])
  return null
}
