import { Table } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { FilterLink } from '../FilterLink'
import { ShowLink } from '../ShowLink'
import { drillTo } from '../../utils/statsNav'
import type { Scope } from '../../utils/showFilters'
import type { ChartTableData, ChartTableRow } from './chartTable'

interface Props {
  data: ChartTableData
  // Accessible name, e.g. "Top Genres table"
  ariaLabel: string
  // The chart's height — the table scrolls inside it, so the card keeps its size
  height: number
  // Active Statistics scope — a label link leads where a click on the chart element does
  scope?: Scope | undefined
}

// Full names (no truncation). A row with a drill target links where the chart element leads: one
// show → ShowLink (/shows/<integer id>, Show Detail prefetch), a list → FilterLink to drillTo's
// showsLink target (scope kept). Others are plain text.
function rowLabel(row: ChartTableRow, labelTitle: string, scope?: Scope) {
  const { target, label } = row
  if (!target) return label
  if (target.kind === 'show') {
    return (
      <ShowLink tvId={target.tvId} ariaLabel={`Open ${label}`} style={{ display: 'inline' }}>
        {label}
      </ShowLink>
    )
  }
  return (
    <FilterLink
      to={drillTo(target, scope)}
      ariaLabel={`Shows for ${labelTitle.toLowerCase()} ${label}`}
    >
      {label}
    </FilterLink>
  )
}

export function ChartTableView({ data, ariaLabel, height, scope }: Props) {
  const columns: ColumnsType<ChartTableRow> = [
    {
      key: 'label',
      title: data.labelTitle,
      render: (_, row) => rowLabel(row, data.labelTitle, scope),
    },
    ...data.columns.map((c) => ({
      key: c.key,
      title: c.title,
      align: 'right' as const,
      render: (_: unknown, row: ChartTableRow) => row.values[c.key],
    })),
  ]
  return (
    <div style={{ height }}>
      <Table<ChartTableRow>
        aria-label={ariaLabel}
        size="small"
        columns={columns}
        dataSource={data.rows}
        rowKey="key"
        pagination={false}
        // Header row ~39px; the body scrolls inside the chart's height
        scroll={{ y: Math.max(80, height - 40) }}
      />
    </div>
  )
}
