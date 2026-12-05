import type { CSSProperties, ReactNode } from 'react'
import type { Theme } from '../../types/theme'
import { FONT } from '../../constants/layout'

// Recharts <Tooltip> props in theme colors — spread into every chart tooltip (Statistics and the
// Dashboard Ratings chart) alongside its own formatter / labelFormatter. chartText on headerBg is
// contract-tested ≥ 4.5:1 (themes.test.ts). The cursor is the hover band behind bars / areas.
export interface ChartTooltipProps {
  contentStyle: CSSProperties
  labelStyle: CSSProperties
  itemStyle: CSSProperties
  cursor: { fill: string; opacity: number }
}

// A Tooltip `formatter` over numbers: Recharts 3 types the value / name as optional unions
// (number | string | array, string | number) — charts here only ever plot numbers per named series
export type NumberTooltipFormatter = (
  value: number,
  name: string
) => ReactNode | [ReactNode, string]
export const numberTooltip =
  (format: NumberTooltipFormatter) =>
  (value: unknown, name: unknown): ReactNode | [ReactNode, string] =>
    format(Number(value ?? 0), String(name ?? ''))

export function tooltipProps(theme: Theme): ChartTooltipProps {
  return {
    contentStyle: {
      background: theme.headerBg,
      border: `1px solid ${theme.chartGrid}`,
      padding: '8px 12px',
      borderRadius: 6,
      fontSize: FONT.small,
      color: theme.chartText,
    },
    labelStyle: { color: theme.chartText, fontWeight: 600 },
    itemStyle: { color: theme.chartText },
    cursor: { fill: theme.chartGrid, opacity: 0.4 },
  }
}
