import { useEffect, useRef, type ReactNode } from 'react'
import type { TvData } from '../types/series'
import type { TvDataValue } from '../context/useTvDataContext'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { describeDataError, errorCause } from '../utils/dataError'
import { LoadingState } from './LoadingState'
import { ErrorState } from './ErrorState'
import { Button, Typography } from 'antd'
import { FONT, SPACING } from '../constants/layout'
import { requestOpenFile } from '../utils/dataSourceEvents'

// The page's data-context value (a type import only — the gate never reads context itself)
export type DataGateState = TvDataValue

interface Props {
  // The page's useTvData() value — passed in, so this component never reads context itself
  state: DataGateState
  tip?: string | undefined
  // Shown while loading — the page's skeleton; default the generic spinner (with `tip`)
  fallback?: ReactNode
  // The page needs every row (totals, statistics): the first rows of a big file still being parsed
  // show the fallback instead (progressive first paint)
  whole?: boolean
  children: (data: TvData) => ReactNode
}

// The one loading → error → data prelude for data pages; the state's `status` makes the order a
// type, and children only ever see loaded data. Empty / not-found states stay in the page.
// A failed load while offline says so and retries by itself when the connection returns.
export function DataGate({ state, tip, fallback, whole = false, children }: Props) {
  const online = useOnlineStatus()
  const { status, refetch } = state
  // offline → online with an error on screen: retry once (a ref of the previous value — no setState)
  const wasOnline = useRef(online)
  useEffect(() => {
    if (online && !wasOnline.current && status === 'error') refetch()
    wasOnline.current = online
  }, [online, status, refetch])

  switch (state.status) {
    case 'loading':
      return <>{fallback ?? <LoadingState tip={tip} />}</>
    case 'error': {
      if (!online) {
        return (
          <ErrorState
            message="You're offline"
            description="The data will load when you're back online."
            onRetry={refetch}
          />
        )
      }
      const { title, description, action } = describeDataError(state.error)
      return (
        <ErrorState
          message={title}
          description={description}
          onRetry={refetch}
          copyable
          copyText={`${title}\n${description}\n${errorCause(state.error)}`}
          actions={
            action === 'open-file' && (
              <Button id="error-open-file" size="small" onClick={requestOpenFile}>
                Open a CSV file…
              </Button>
            )
          }
        />
      )
    }
    case 'ready':
      if (state.partial && whole) return <>{fallback ?? <LoadingState tip={tip} />}</>
      return (
        <>
          {state.partial && (
            <Typography.Text
              id="data-partial-hint"
              type="secondary"
              role="status"
              style={{ display: 'block', fontSize: FONT.small, marginBottom: SPACING.sm }}
            >
              Loading more…
            </Typography.Text>
          )}
          {children(state.data)}
        </>
      )
  }
}
