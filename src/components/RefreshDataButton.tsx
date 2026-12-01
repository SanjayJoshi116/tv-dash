import { useState } from 'react'
import { Button, Tooltip, message } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import { relativeTime } from '../utils/relativeTime'

interface Props {
  refresh: () => Promise<boolean>
  refreshing: boolean
  loadedAt: number | null
  // First load still running, or it failed (Retry on the page is the path then)
  disabled: boolean
}

// Header "Refresh data": reloads the CSV in the background (useTvData.refresh) — the page stays,
// new data replaces it on success, a failure keeps it and says so. The tooltip's age is computed
// when it opens (no ticking timer).
export function RefreshDataButton({ refresh, refreshing, loadedAt, disabled }: Props) {
  const [now, setNow] = useState(() => Date.now())
  const [messageApi, holder] = message.useMessage()
  const age = relativeTime(loadedAt, now)
  const onClick = async () => {
    if (!(await refresh())) messageApi.error("Couldn't refresh the data")
  }
  return (
    <>
      {holder}
      <Tooltip
        title={refreshing ? 'Refreshing…' : age ? `Loaded ${age} — refresh data` : 'Refresh data'}
        onOpenChange={open => { if (open) setNow(Date.now()) }}
      >
        <Button
          id="refresh-data"
          type="text"
          icon={<ReloadOutlined spin={refreshing} />}
          aria-label="Refresh data"
          aria-busy={refreshing}
          disabled={disabled}
          onClick={() => { if (!refreshing) void onClick() }}
        />
      </Tooltip>
    </>
  )
}
