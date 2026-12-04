import { useState } from 'react'
import { Slider, Typography } from 'antd'
import type { Range } from '../types/filters'
import { FONT } from '../constants/layout'

const { Text } = Typography

export const formatRange = ([min, max]: Range, digits: number) =>
  `${min.toFixed(digits)}–${max.toFixed(digits)}`

interface RangeFilterProps {
  id: string
  label: string
  span: Range
  value: Range | null
  step: number
  digits: number
  handleLabels: [string, string]
  marks: readonly number[]
  onCommit: (value: Range | null) => void
}

// A range slider that shows its live value while dragging and commits once, on release (one
// history entry per drag). Back at the full span commits null (inactive).
export function RangeFilter({
  id,
  label,
  span,
  value,
  step,
  digits,
  handleLabels,
  marks,
  onCommit,
}: RangeFilterProps) {
  const [draft, setDraft] = useState<Range | null>(null)
  const shown = draft ?? value ?? span
  // A range slider always reports two values; a missing one reads as its span end
  const toRange = (v: number[]): Range => [v[0] ?? span[0], v[1] ?? span[1]]
  return (
    <div>
      <Text type="secondary" style={{ fontSize: FONT.small }} id={`${id}-label`}>
        {label}: {formatRange(shown, digits)}
      </Text>
      <Slider
        id={id}
        range
        min={span[0]}
        max={span[1]}
        step={step}
        marks={Object.fromEntries(marks.map((m) => [m, String(m)]))}
        value={[...shown]}
        onChange={(v) => setDraft(toRange(v))}
        onChangeComplete={(v) => {
          setDraft(null)
          const [min, max] = toRange(v)
          onCommit(min === span[0] && max === span[1] ? null : [min, max])
        }}
        ariaLabelForHandle={handleLabels}
        tooltip={{ formatter: (v) => (v == null ? '' : v.toFixed(digits)) }}
        style={{ marginInline: 8 }}
      />
    </div>
  )
}

// A first-air span worth a slider (yearBounds gives null for no known year, one value for one year)
export const isYearSpan = (span: Range | null): span is Range => span != null && span[0] < span[1]

// The first-air-year slider (Shows "More filters" + Statistics scope)
export function YearRangeFilter({
  id,
  span,
  value,
  onCommit,
}: Pick<RangeFilterProps, 'id' | 'span' | 'value' | 'onCommit'>) {
  return (
    <RangeFilter
      id={id}
      label="First aired"
      span={span}
      value={value}
      step={1}
      digits={0}
      handleLabels={['Earliest first-air year', 'Latest first-air year']}
      marks={span}
      onCommit={onCommit}
    />
  )
}
