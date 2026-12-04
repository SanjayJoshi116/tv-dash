import { useMemo, useState } from 'react'
import { Modal } from 'antd'
import { useSuspendShortcuts } from '../../hooks/useShortcutsSuspended'
import type { Scope } from '../../utils/showFilters'
import type { DrillTarget } from '../../utils/statsNav'
import { ChartActions } from './ChartActions'
import { ChartTableView } from './ChartTableView'
import type { ChartContext, ChartDef } from './chartTable'

interface Props {
  chart: ChartDef
  ctx: ChartContext
  // Starts in the card's view; toggled independently inside the dialog
  initialTableMode: boolean
  scope?: Scope | undefined
  onClose: () => void
}

// Expanded chart height: most of the viewport, capped
const expandedHeight = () => Math.round(Math.min(window.innerHeight * 0.7, 640))

// One chart in a large dialog: same tooltip / drill-down / table toggle, taller. Mounted only while
// open (ChartsSection renders it for the expanded id), so its state starts fresh each time. antd
// returns focus to the Expand button on close; global shortcuts are off while it's open.
export function ExpandedChart({ chart, ctx, initialTableMode, scope, onClose }: Props) {
  const [open, setOpen] = useState(true)
  const [tableMode, setTableMode] = useState(initialTableMode)
  const [height] = useState(expandedHeight)
  useSuspendShortcuts(open)

  // A drill-down closes the dialog, then navigates
  const bigCtx = useMemo<ChartContext>(
    () => ({
      ...ctx,
      chartHeight: height,
      barHeight: height,
      onDrill: (target: DrillTarget) => {
        setOpen(false)
        ctx.onDrill(target)
      },
    }),
    [ctx, height]
  )
  const { node } = chart.render(bigCtx)

  return (
    <Modal
      open={open}
      title={
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, paddingRight: 32 }}>
          <span>{chart.title}</span>
          <ChartActions
            id={chart.id}
            title={chart.title}
            tableMode={tableMode}
            onToggleTable={() => setTableMode((m) => !m)}
            idSuffix="-dialog"
          />
        </span>
      }
      onCancel={() => setOpen(false)}
      afterOpenChange={(visible) => {
        if (!visible) onClose()
      }}
      footer={null}
      centered
      destroyOnHidden
      width="min(1100px, 95vw)"
    >
      <div id={`chart-${chart.id}-dialog`}>
        {tableMode ? (
          <ChartTableView
            data={chart.table(bigCtx)}
            ariaLabel={`${chart.title} table`}
            height={height}
            scope={scope}
          />
        ) : (
          node
        )}
      </div>
    </Modal>
  )
}
