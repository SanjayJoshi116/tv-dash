import { useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import { useRefreshOnVisible } from '../hooks/useRefreshOnVisible'
import { getAppTvDataStore, type TvDataStore } from '../data/tvDataStore'
import { TvDataContext, TvDataStoreContext, TvMetaContext, type TvDataValue, type TvMetaValue } from './useTvDataContext'

// Hands the TV data store down: the store itself (selector hooks such as useShow), and its state split
// into the data context (pages) and the meta context (shell), each memoized on exactly its own fields.
// `store` defaults to the page's store (main.tsx started it before React rendered); start() here is
// idempotent, and it's never stopped — StrictMode's double effects can't restart the boot.
export function TvDataProvider({ children, store = getAppTvDataStore() }: { children: ReactNode; store?: TvDataStore }) {
  useEffect(() => { store.start() }, [store])
  const source = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  const { status, refetch, warnings, loadedAt, refreshing, refresh, revalidateFailed, loadTiming, opening, openFile, switchToSiteData, refreshLocal, reconnect } = source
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
      warnings, loadedAt, refreshing, refresh, revalidateFailed, loadTiming,
      source: dataSource, opening, openFile, switchToSiteData, refreshLocal, reconnect,
    }),
    [warnings, loadedAt, refreshing, refresh, revalidateFailed, loadTiming, dataSource, opening, openFile, switchToSiteData, refreshLocal, reconnect],
  )

  return (
    <TvDataStoreContext.Provider value={store}>
      <TvDataContext.Provider value={dataValue}>
        <TvMetaContext.Provider value={metaValue}>{children}</TvMetaContext.Provider>
      </TvDataContext.Provider>
    </TvDataStoreContext.Provider>
  )
}
