import { Alert, Button, Space } from 'antd'
import type { PendingReplace } from '../context/useTvDataContext'
import { SECTION_GAP } from '../constants/layout'
import { countLabel, formatCount } from '../utils/format'

interface Props {
  pending: PendingReplace
  accept: () => void
  reject: () => void
}

// What the held data looks like next to the current one: the rule that held it
export function describePending({ current, next, reason }: PendingReplace): string {
  switch (reason) {
    case 'fewer-shows':
      return `The new file has ${countLabel(next.rows, ['show', 'shows'])} instead of ${formatCount(current.rows)} — load it anyway?`
    case 'more-skipped': {
      const more = next.skipped - current.skipped
      return `The new file skips ${countLabel(more, ['more row', 'more rows'])} than the current one — load it anyway?`
    }
  }
}

// Shell-level: a background reload (refresh, a followed file's re-read, the check after an instant
// start) would shrink the library a lot — maybe a half-written or broken save. The current data
// stays (and the saved copy isn't overwritten) until the user answers.
export function ReplaceConfirmNotice({ pending, accept, reject }: Props) {
  return (
    <Alert
      id="replace-confirm-notice"
      type="warning"
      showIcon
      role="alert"
      style={{ marginBottom: SECTION_GAP }}
      message={describePending(pending)}
      description={`${pending.name} changed. Until you choose, the current data stays.`}
      action={
        <Space direction="vertical" size={4}>
          <Button size="small" type="primary" onClick={accept}>
            Load it
          </Button>
          <Button size="small" onClick={reject}>
            Keep current
          </Button>
        </Space>
      }
    />
  )
}
