import { useState } from 'react'
import { Alert, Button } from 'antd'
import { SECTION_GAP } from '../constants/ui'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { relativeTime } from '../utils/relativeTime'

interface Props {
  // The background check after an instant start (saved copy) failed
  revalidateFailed: boolean
  // When the saved copy was last confirmed by the server
  savedAt: number | null
  refreshing: boolean
  refresh: () => Promise<boolean>
}

// Shell-level: the dashboard opened with the saved copy and couldn't reach the newer data. Offline,
// OfflineNotice says it instead. Gone with the next successful load or refresh. Retry = a normal
// background refresh (a failure keeps the notice).
export function StaleDataNotice({ revalidateFailed, savedAt, refreshing, refresh }: Props) {
  const online = useOnlineStatus()
  // Read when the notice renders for a new saved time (no ticking timer, like the Refresh tooltip)
  const [now] = useState(() => Date.now())
  if (!revalidateFailed || !online) return null
  const age = relativeTime(savedAt, now)
  return (
    <Alert
      id="stale-data-notice"
      type="info"
      showIcon
      role="status"
      style={{ marginBottom: SECTION_GAP }}
      message={`Showing saved data — it may be out of date${age ? ` (saved ${age})` : ''}`}
      action={
        <Button size="small" loading={refreshing} onClick={() => void refresh()}>
          Retry
        </Button>
      }
    />
  )
}
