import { useEffect, useRef, useState } from 'react'
import { Button, Tooltip, message } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import { describeChange, formatLoadTiming, relativeTime } from '../utils/format'
import { onRefreshRequest } from '../utils/dataSourceEvents'
import type { LoadTiming } from '../utils/loadTiming'
import type { LastChange } from '../context/useTvDataContext'

// Local data has no server copy: the tooltip and a remote Refresh request both say what to do
const LOCAL_DATA_HINT = 'Local data — use Open again in Data to update it'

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
  // What the last reload changed — announced after a click ("2 shows added, 1 updated")
  lastChange?: LastChange | null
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
  lastChange = null,
}: Props) {
  const [now, setNow] = useState(() => Date.now())
  const [messageApi, holder] = message.useMessage()
  const age = relativeTime(loadedAt, now)
  // Development builds only: production shows no timing text
  const timing = import.meta.env.DEV && loadTiming ? ` · ${formatLoadTiming(loadTiming)}` : ''
  // A click waiting for its result: the next lastChange (a new object per publish, also for an
  // unchanged text) is its outcome — whether it lands before or after refresh() resolves
  const announcePending = useRef(false)
  const lastChangeSeen = useRef(lastChange)
  // The lastChange a click started from, and a render after its refresh() resolved: a refresh that
  // published nothing (held by the shrink guard, a text the user declined) must not leave the click
  // waiting for a later, unrelated publish
  const clickedFrom = useRef<LastChange | null>(null)
  const [settled, setSettled] = useState(0)
  useEffect(() => {
    if (lastChange === lastChangeSeen.current) return
    lastChangeSeen.current = lastChange
    if (!announcePending.current || lastChange?.origin !== 'network') return
    announcePending.current = false
    messageApi.success(`Refreshed · ${describeChange(lastChange.change)}`)
  }, [lastChange, messageApi])
  useEffect(() => {
    // (Runs after the effect above: a publish in this render was announced there)
    if (settled > 0 && lastChange === clickedFrom.current) announcePending.current = false
  }, [settled, lastChange])
  const onClick = async () => {
    announcePending.current = true
    clickedFrom.current = lastChange
    if (!(await refresh())) {
      announcePending.current = false
      messageApi.error("Couldn't refresh the data")
      return
    }
    // The store has published by now if it's going to; the next render's props show it
    setSettled((n) => n + 1)
  }
  // A Refresh request from elsewhere (quick switcher) runs the same path as a click: same toasts.
  // When it can't run (local data, a refresh running, the first load) it says why — the dialog
  // that asked has closed, so silence would look like nothing happened. Latest props via a ref (set after
  // render), so the subscription is made once.
  const requestRef = useRef<() => void>(() => {})
  useEffect(() => {
    requestRef.current = () => {
      if (localData) messageApi.info(LOCAL_DATA_HINT)
      else if (refreshing) messageApi.info('Already refreshing…')
      else if (disabled) messageApi.info('The data is still loading')
      else void onClick()
    }
  })
  useEffect(() => onRefreshRequest(() => requestRef.current()), [])

  return (
    <>
      {holder}
      <Tooltip
        title={
          localData
            ? LOCAL_DATA_HINT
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
