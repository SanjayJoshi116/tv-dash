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
  // A local file / demo data: no server copy to refresh ("Open again" in the Data panel instead)
  localData?: boolean
}

// Header "Refresh data": reloads the CSV in the background (useTvDataSource's refresh) — the page stays,
// new data replaces it on success, a failure keeps it and says so. The tooltip's age is computed
// when it opens (no ticking timer).
export function RefreshDataButton({ refresh, refreshing, loadedAt, disabled, localData = false }: Props) {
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
        title={localData ? 'Local data — use Open again in Data to update it' : refreshing ? 'Refreshing…' : age ? `Loaded ${age} — refresh data` : 'Refresh data'}
        onOpenChange={open => { if (open) setNow(Date.now()) }}
      >
        <Button
          id="refresh-data"
          type="text"
          icon={<ReloadOutlined spin={refreshing} />}
          aria-label="Refresh data"
          aria-busy={refreshing}
          disabled={disabled || localData}
          onClick={() => { if (!refreshing) void onClick() }}
        />
      </Tooltip>
    </>
  )
}
