import { Button, Drawer, Switch, Typography } from 'antd'
import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons'
import type { Theme } from '../../types/theme'
import { SPACING } from '../../constants/layout'
import { useSuspendShortcuts } from '../../hooks/useShortcutsSuspended'
import { useBreakpoints } from '../../hooks/useBreakpoints'
import { columnEntries } from '../../utils/dashboardLayout'
import {
  COLUMN_LABELS,
  DASHBOARD_COLUMNS,
  sectionDef,
  type DashboardLayout,
  type SectionId,
} from './sections'

const { Text } = Typography

interface Props {
  open: boolean
  onClose: () => void
  layout: DashboardLayout
  onToggle: (id: SectionId, visible: boolean) => void
  onMove: (id: SectionId, dir: 'up' | 'down') => void
  onReset: () => void
  theme: Theme
}

const moveId = (id: SectionId, dir: 'up' | 'down') => `dash-move-${id}-${dir}`

// Per section: show / hide switch + move up / down within its column; grouped by column
export function CustomizeDrawer({
  open,
  onClose,
  layout,
  onToggle,
  onMove,
  onReset,
  theme,
}: Props) {
  const screens = useBreakpoints()
  // The drawer owns the keyboard while open (like the cheat sheet / picker)
  useSuspendShortcuts(open)

  const move = (id: SectionId, dir: 'up' | 'down') => {
    onMove(id, dir)
    // React may re-insert the moved row's node, which drops focus — put it back on the same button,
    // or on its twin when the row reached the column's end (the pressed one is now disabled)
    requestAnimationFrame(() => {
      const same = document.getElementById(moveId(id, dir)) as HTMLButtonElement | null
      const other = document.getElementById(
        moveId(id, dir === 'up' ? 'down' : 'up')
      ) as HTMLButtonElement | null
      ;(same && !same.disabled ? same : other)?.focus()
    })
  }

  return (
    <Drawer
      title="Customize dashboard"
      placement="right"
      open={open}
      onClose={onClose}
      width={screens.md ? 400 : '100%'}
      footer={
        <Button id="dash-layout-reset" onClick={onReset}>
          Reset to default
        </Button>
      }
    >
      {DASHBOARD_COLUMNS.map((column) => {
        const entries = columnEntries(layout, column)
        return (
          <section
            key={column}
            aria-labelledby={`dash-column-${column}`}
            style={{ marginBottom: SPACING.xl }}
          >
            <Text
              id={`dash-column-${column}`}
              strong
              style={{ display: 'block', marginBottom: SPACING.sm }}
            >
              {COLUMN_LABELS[column]}
            </Text>
            {entries.map((e, i) => {
              const { label } = sectionDef(e.id)
              const switchId = `dash-section-${e.id}`
              return (
                <div
                  key={e.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: SPACING.sm,
                    padding: `${SPACING.xs}px 0`,
                    borderBottom: `1px solid ${theme.borderColor}`,
                  }}
                >
                  <Switch
                    id={switchId}
                    size="small"
                    checked={e.visible}
                    onChange={(v) => onToggle(e.id, v)}
                  />
                  <label htmlFor={switchId} style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}>
                    <Text {...(e.visible ? {} : { type: 'secondary' as const })}>{label}</Text>
                  </label>
                  <Button
                    id={moveId(e.id, 'up')}
                    size="small"
                    type="text"
                    icon={<ArrowUpOutlined />}
                    aria-label={`Move ${label} up`}
                    disabled={i === 0}
                    onClick={() => move(e.id, 'up')}
                  />
                  <Button
                    id={moveId(e.id, 'down')}
                    size="small"
                    type="text"
                    icon={<ArrowDownOutlined />}
                    aria-label={`Move ${label} down`}
                    disabled={i === entries.length - 1}
                    onClick={() => move(e.id, 'down')}
                  />
                </div>
              )
            })}
          </section>
        )
      })}
    </Drawer>
  )
}
