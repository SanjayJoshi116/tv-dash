import { useEffect } from 'react'
import { markFirstChart } from '../utils/loadTiming'

// Called by a component that renders a chart: records `tvdash:first-chart` (page load → the first
// chart committed) once per page load, after the first commit where `enabled` is true (a card showing
// its empty state passes false).
export function useFirstChartMark(enabled = true): void {
  useEffect(() => {
    if (enabled) markFirstChart()
  }, [enabled])
}
