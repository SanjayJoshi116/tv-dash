import type { CSSProperties } from 'react'
import { Tag, Tooltip } from 'antd'
import {
  CheckOutlined,
  ClockCircleOutlined,
  ExperimentOutlined,
  StopOutlined,
  SyncOutlined,
  ToolOutlined,
} from '@ant-design/icons'
import { statusDescription, statusLabel, statusTagColor } from '../constants/colors'
import type { KnownStatus } from '../types/series'
import { lookup } from '../utils/lookup'

// Icon per known status — a non-color channel next to the tag color. Lives here, not in
// constants/colors.ts, which utils import (no React / icons there). A status added to
// KNOWN_STATUSES without an icon fails to compile.
type IconComponent = typeof SyncOutlined
const STATUS_ICONS = {
  'Returning Series': SyncOutlined,
  Ended: CheckOutlined,
  Canceled: StopOutlined,
  'In Production': ToolOutlined,
  Planned: ClockCircleOutlined,
  Pilot: ExperimentOutlined,
} as const satisfies Record<KnownStatus, IconComponent>

// The icon for a status read from the CSV (decorative: the name carries the meaning), or null if unknown
export function statusIcon(status: string, style?: CSSProperties) {
  const Icon = lookup<IconComponent>(STATUS_ICONS, status)
  return Icon ? <Icon aria-hidden="true" style={style} /> : null
}

interface Props {
  status: string
  // Inside a link (or a dense table row): the description goes in `title` instead of a focusable
  // Tooltip trigger, so the tag adds no nested interactive element / extra tab stop
  plain?: boolean
  style?: CSSProperties
}

// A status tag: preset color, icon, label, and its one-line description on hover / focus.
// Unknown statuses: their own text, no icon, no description.
export function StatusTag({ status, plain = false, style }: Props) {
  const description = statusDescription(status)
  const tooltip = description != null && !plain
  const tag = (
    <Tag
      color={statusTagColor(status)}
      icon={statusIcon(status)}
      title={plain ? description : undefined}
      tabIndex={tooltip ? 0 : undefined}
      {...(style ? { style } : {})}
    >
      {statusLabel(status)}
    </Tag>
  )
  return tooltip ? (
    <Tooltip title={description} trigger={['hover', 'focus']}>
      {tag}
    </Tooltip>
  ) : (
    tag
  )
}
