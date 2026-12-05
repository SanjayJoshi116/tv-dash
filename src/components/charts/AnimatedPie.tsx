import { useEffect, useState, type ReactNode } from 'react'
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  type PieLabelRenderProps,
} from 'recharts'
import { BUCKET_KEYS, type Bucket } from '../../types/series'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { DRILL_HINT } from './chartHints'
import { numberTooltip, type ChartTooltipProps } from './tooltipProps'
import { countLabel } from '../../utils/format'
import { MOTION, TIMING } from '../../constants/motion'

// Pie + legend that fades in after the slice animation. The anim-done flag lives here,
// not in ChartsSection, so it resets whenever the tab pane remounts (destroyOnHidden) —
// otherwise the legend would be fully visible while the pie replays its entry animation.
// Reduced motion: no animation → onAnimationEnd never fires, so the legend must not wait for it.
export type PieLabel = false | ((p: PieLabelRenderProps) => string)
interface Props {
  data: Bucket<string>[]
  colors: string[]
  height: number
  ariaLabel: string
  innerRadius?: number
  outerRadius: number
  label: PieLabel
  tooltip: ChartTooltipProps
  // Slice index → drill-down (the tooltip then carries the hint)
  onSliceClick: (index: number) => void
  // Optional decorative icon before a legend entry's name (status icons)
  legendIcon?: (name: string) => ReactNode
}
export function AnimatedPie({
  data,
  colors,
  height,
  ariaLabel,
  innerRadius,
  outerRadius,
  label,
  tooltip,
  onSliceClick,
  legendIcon,
}: Props) {
  const reducedMotion = usePrefersReducedMotion()
  const [animDone, setAnimDone] = useState(false)
  // Latch: a legend shown under reduced motion stays shown if the preference is switched off
  // (Recharts would replay the entry animation with the legend hidden). Plain effect on
  // purpose — see CLAUDE.md on set-state-in-effect under StrictMode.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (reducedMotion) setAnimDone(true)
  }, [reducedMotion])
  return (
    <ResponsiveContainer
      width="100%"
      height={height}
      debounce={TIMING.chartResizeDebounce}
      aria-label={ariaLabel}
    >
      <PieChart>
        <Pie
          data={data}
          dataKey={BUCKET_KEYS.value}
          nameKey={BUCKET_KEYS.key}
          cx="50%"
          cy="50%"
          {...(innerRadius != null ? { innerRadius } : {})}
          outerRadius={outerRadius}
          label={label}
          labelLine={false}
          isAnimationActive={!reducedMotion}
          onAnimationEnd={() => setAnimDone(true)}
          onClick={(_, i) => onSliceClick(i)}
          cursor="pointer"
        >
          {data.map((_, i) => (
            <Cell key={i} {...(colors[i] != null ? { fill: colors[i] } : {})} />
          ))}
        </Pie>
        <Tooltip
          {...tooltip}
          formatter={numberTooltip((v, name) => [
            `${countLabel(v, ['show', 'shows'])} · ${DRILL_HINT}`,
            name,
          ])}
        />
        <Legend
          // Slice order, like Recharts 2 (Recharts 3 sorts by name by default)
          itemSorter={null}
          {...(reducedMotion
            ? {}
            : { wrapperStyle: { opacity: animDone ? 1 : 0, transition: MOTION.pieLegendFade } })}
          {...(legendIcon
            ? {
                formatter: (value: string) => (
                  <>
                    {legendIcon(value)}
                    {value}
                  </>
                ),
              }
            : {})}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
