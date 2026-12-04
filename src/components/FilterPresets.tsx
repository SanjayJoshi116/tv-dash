import { useState } from 'react'
import { Button, Input, Modal, Popconfirm, Typography } from 'antd'
import { BookOutlined, CloseOutlined, SaveOutlined } from '@ant-design/icons'
import type { Filters } from '../types/filters'
import {
  PRESET_LIMIT,
  PRESET_NAME_MAX,
  presetSummary,
  type FilterPreset,
} from '../utils/filterPresets'
import { useSuspendShortcuts } from '../hooks/useShortcutsSuspended'
import { focusOnOpen } from '../utils/a11y'
import { FONT } from '../constants/layout'

const { Text } = Typography

interface SaveProps {
  filters: Filters
  // Returns false when the view couldn't be saved (limit reached)
  onSave: (name: string) => boolean
  count: number
}

// "Save view" (FilterBar's count / export row) + its name dialog
export function SaveViewButton({ filters, onSave, count }: SaveProps) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  useSuspendShortcuts(open)
  const trimmed = name.trim()
  const submit = () => {
    if (!trimmed) return
    if (onSave(trimmed)) setOpen(false)
    else setError(`You can keep up to ${PRESET_LIMIT} saved views — delete one first.`)
  }
  return (
    <>
      <Button
        id="shows-save-view"
        size="small"
        icon={<SaveOutlined />}
        onClick={() => {
          setName(presetSummary(filters))
          setError(null)
          setOpen(true)
        }}
      >
        Save view
      </Button>
      <Modal
        title="Save view"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={submit}
        okText="Save"
        okButtonProps={{ disabled: !trimmed }}
        destroyOnHidden
        afterOpenChange={focusOnOpen('shows-view-name')}
      >
        <label htmlFor="shows-view-name" style={{ display: 'block', marginBottom: 6 }}>
          Name
        </label>
        <Input
          id="shows-view-name"
          name="view-name"
          value={name}
          maxLength={PRESET_NAME_MAX}
          showCount
          onChange={(e) => {
            setName(e.target.value)
            setError(null)
          }}
          onPressEnter={submit}
        />
        <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: FONT.small }}>
          Saves the current filters and sort ({count} of {PRESET_LIMIT} views used). Saving with an
          existing name replaces it.
        </Text>
        {error && (
          <Text type="danger" role="alert" style={{ display: 'block', marginTop: 8 }}>
            {error}
          </Text>
        )}
      </Modal>
    </>
  )
}

interface ListProps {
  presets: readonly FilterPreset[]
  onApply: (preset: FilterPreset) => void
  onDelete: (name: string) => void
}

// Saved views above the results: a button per view (applies it) + a delete button with a confirm.
// Names render as text only.
export function FilterPresets({ presets, onApply, onDelete }: ListProps) {
  if (!presets.length) return null
  return (
    <div
      id="shows-saved-views"
      role="group"
      aria-label="Saved views"
      style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 12 }}
    >
      <Text type="secondary" style={{ fontSize: FONT.small }}>
        <BookOutlined /> Saved views
      </Text>
      {presets.map((p) => (
        <span key={p.name} style={{ display: 'inline-flex', alignItems: 'center' }}>
          <Button
            size="small"
            onClick={() => onApply(p)}
            style={{ borderTopRightRadius: 0, borderBottomRightRadius: 0 }}
          >
            {p.name}
          </Button>
          <Popconfirm
            title={<>Delete view &ldquo;{p.name}&rdquo;?</>}
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => onDelete(p.name)}
          >
            <Button
              size="small"
              icon={<CloseOutlined />}
              aria-label={`Delete view ${p.name}`}
              style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0, marginLeft: -1 }}
            />
          </Popconfirm>
        </span>
      ))}
    </div>
  )
}
