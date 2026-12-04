import { Button, Tooltip } from 'antd'
import { BarChartOutlined, ExpandAltOutlined, TableOutlined } from '@ant-design/icons'
import type { ChartId } from './chartCount'

interface Props {
  id: ChartId
  title: string
  tableMode: boolean
  onToggleTable: () => void
  // Absent inside the expanded dialog (no Expand there)
  onExpand?: () => void
  // Ids differ inside the dialog so the card's buttons stay unique
  idSuffix?: string
}

// Card header actions: View as table ↔ chart, Expand
export function ChartActions({
  id,
  title,
  tableMode,
  onToggleTable,
  onExpand,
  idSuffix = '',
}: Props) {
  return (
    <span style={{ display: 'inline-flex', gap: 4 }}>
      <Tooltip title={tableMode ? 'View as chart' : 'View as table'}>
        <Button
          id={`chart-${id}-table${idSuffix}`}
          size="small"
          type="text"
          icon={tableMode ? <BarChartOutlined /> : <TableOutlined />}
          aria-pressed={tableMode}
          // One label; aria-pressed says which view is on
          aria-label={`View ${title} as table`}
          onClick={onToggleTable}
        />
      </Tooltip>
      {onExpand && (
        <Tooltip title="Expand">
          <Button
            id={`chart-${id}-expand`}
            size="small"
            type="text"
            icon={<ExpandAltOutlined />}
            aria-label={`Expand ${title}`}
            aria-haspopup="dialog"
            onClick={onExpand}
          />
        </Tooltip>
      )}
    </span>
  )
}
