import { useState } from 'react'
import { Button, Tooltip, message } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import { formatLoadTiming, relativeTime } from '../utils/format'
import type { LoadTiming } from '../utils/loadTiming'

interface Props {
  refresh: () => Promise<boolean>
  refreshing: boolean
  loadedAt: number | null
  // The last load's durations — shown in development builds only
  loadTiming?: LoadTiming | null
  // First load still running, or it failed (Retry on the page is the path then)
  disabled: boolean
  // A local file / demo data: no server copy to refresh ("Open again" in the Data panel instead)
  localData?: boolean
}

// Header "Refresh data": reloads the CSV in the background (the data store's refresh) — the page stays,
// new data replaces it on success, a failure keeps it and says so. The tooltip's age is computed
// when it opens (no ticking timer).
export function RefreshDataButton({
  refresh,
  refreshing,
  loadedAt,
  loadTiming = null,
  disabled,
  localData = false,
}: Props) {
  const [now, setNow] = useState(() => Date.now())
  const [messageApi, holder] = message.useMessage()
  const age = relativeTime(loadedAt, now)
  // Development builds only: production shows no timing text
  const timing = import.meta.env.DEV && loadTiming ? ` · ${formatLoadTiming(loadTiming)}` : ''
  const onClick = async () => {
    if (!(await refresh())) messageApi.error("Couldn't refresh the data")
  }
  return (
    <>
      {holder}
      <Tooltip
        title={
          localData
            ? 'Local data — use Open again in Data to update it'
            : refreshing
              ? 'Refreshing…'
              : age
                ? `Loaded ${age}${timing} — refresh data`
                : 'Refresh data'
        }
        onOpenChange={(open) => {
          if (open) setNow(Date.now())
        }}
      >
        <Button
          id="refresh-data"
          type="text"
          icon={<ReloadOutlined spin={refreshing} />}
          aria-label="Refresh data"
          aria-busy={refreshing}
          disabled={disabled || localData}
          onClick={() => {
            if (!refreshing) void onClick()
          }}
        />
      </Tooltip>
    </>
  )
}
