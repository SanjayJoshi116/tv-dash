import { useEffect, useRef, type ReactNode } from 'react'
import type { TvSeries } from '../types/series'
import type { TvDataContextValue } from '../context/useTvDataContext'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { LoadingState } from './LoadingState'
import { ErrorState } from './ErrorState'

export type DataGateState = Pick<TvDataContextValue, 'data' | 'loading' | 'error' | 'refetch'>

interface Props {
  // The page's useTvDataContext() value — passed in, so this component never reads context itself
  state: DataGateState
  tip?: string
  // Shown while loading — the page's skeleton; default the generic spinner (with `tip`)
  fallback?: ReactNode
  children: (data: TvSeries[]) => ReactNode
}

// The one loading → error → data prelude for data pages (CLAUDE.md order): loading wins over a
// stale error, and children only ever see loaded data. Empty / not-found states stay in the page.
// A failed load while offline says so and retries by itself when the connection returns.
export function DataGate({ state, tip, fallback, children }: Props) {
  const online = useOnlineStatus()
  const { error, refetch } = state
  // offline → online with an error on screen: retry once (a ref of the previous value — no setState)
  const wasOnline = useRef(online)
  useEffect(() => {
    if (online && !wasOnline.current && error) refetch()
    wasOnline.current = online
  }, [online, error, refetch])

  if (state.loading) return <>{fallback ?? <LoadingState tip={tip} />}</>
  if (error) {
    return online
      ? <ErrorState message="Failed to load data" description={error} onRetry={refetch} copyable />
      : <ErrorState message="You're offline" description="The data will load when you're back online." onRetry={refetch} />
  }
  return <>{children(state.data)}</>
}
