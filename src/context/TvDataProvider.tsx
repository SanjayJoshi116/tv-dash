import { useEffect, useMemo, type ReactNode } from 'react'
import { useTvDataSource } from '../hooks/useTvDataSource'
import { useRefreshOnVisible } from '../hooks/useRefreshOnVisible'
import { TvDataContext, TvMetaContext, type TvDataValue, type TvMetaValue } from './useTvDataContext'

// Splits the fetch lifecycle's state into the data context (pages) and the meta context (shell),
// each memoized on exactly its own fields.
export function TvDataProvider({ children }: { children: ReactNode }) {
  const source = useTvDataSource()
  const { status, refetch, warnings, loadedAt, refreshing, refresh, revalidateFailed, opening, openFile, switchToSiteData, refreshLocal, reconnect } = source
  const dataSource = source.source
  const error = source.status === 'error' ? source.error : null
  const data = source.status === 'ready' ? source.data : null

  // Back to the tab with data ≥ 30s old → background refresh (failures ignored)
  useRefreshOnVisible({ refresh, enabled: status === 'ready', loadedAt })

  // Dev only (the tvdash-csv-watch plugin): a saved CSV refreshes the data in place. A save can
  // arrive as several file events (temp file + replace), so they're coalesced. `import.meta.hot` is
  // undefined in builds, so this block is dropped there.
  useEffect(() => {
    const hot = import.meta.hot
    if (!hot) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const onCsv = () => {
      clearTimeout(timer)
      timer = setTimeout(() => void refresh(), 200)
    }
    hot.on('tvdash:csv', onCsv)
    return () => {
      clearTimeout(timer)
      // Vitest's hot context has no `off`
      if (typeof hot.off === 'function') hot.off('tvdash:csv', onCsv)
    }
  }, [refresh])

  const dataValue = useMemo((): TvDataValue => {
    if (status === 'loading') return { status, refetch }
    if (status === 'error') return { status, error: error!, refetch }
    return { status, data: data!, refetch }
  }, [status, error, data, refetch])

  const metaValue = useMemo(
    (): TvMetaValue => ({
      warnings, loadedAt, refreshing, refresh, revalidateFailed,
      source: dataSource, opening, openFile, switchToSiteData, refreshLocal, reconnect,
    }),
    [warnings, loadedAt, refreshing, refresh, revalidateFailed, dataSource, opening, openFile, switchToSiteData, refreshLocal, reconnect],
  )

  return (
    <TvDataContext.Provider value={dataValue}>
      <TvMetaContext.Provider value={metaValue}>{children}</TvMetaContext.Provider>
    </TvDataContext.Provider>
  )
}
