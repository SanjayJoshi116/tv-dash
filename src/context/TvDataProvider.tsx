import { useEffect, type ReactNode } from 'react'
import { useRefreshOnVisible } from '../hooks/useRefreshOnVisible'
import { useStoreSelector } from '../hooks/useStoreSelector'
import { getAppTvDataStore, type TvDataStore } from '../data/tvDataStore'
import { TvDataStoreContext, type TvDataState } from './useTvDataContext'
import { shallowEqual } from '../utils/shallowEqual'
import { TIMING } from '../constants/motion'

// What the provider's own effects need (refresh on tab return, dev CSV reload)
const selectRefresh = ({ refresh, status, loadedAt }: TvDataState) => ({
  refresh,
  ready: status === 'ready',
  loadedAt,
})

// Hands the TV data store down; useTvData / useTvMeta / useShow / useOpenProgress are selectors over
// it (each consumer re-renders only on its own slice). `store` defaults to the page's store (main.tsx
// started it before React rendered); start() here is idempotent, and it's never stopped —
// StrictMode's double effects can't restart the boot.
export function TvDataProvider({
  children,
  store = getAppTvDataStore(),
}: {
  children: ReactNode
  store?: TvDataStore
}) {
  useEffect(() => {
    store.start()
  }, [store])
  const { refresh, ready, loadedAt } = useStoreSelector(store, selectRefresh, shallowEqual)

  // Back to the tab with data ≥ 30s old → background refresh (failures ignored)
  useRefreshOnVisible({ refresh, enabled: ready, loadedAt })

  // Dev only (the tvdash-csv-watch plugin): a saved CSV refreshes the data in place. A save can
  // arrive as several file events (temp file + replace), so they're coalesced. `import.meta.hot` is
  // undefined in builds, so this block is dropped there.
  useEffect(() => {
    const hot = import.meta.hot
    if (!hot) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const onCsv = () => {
      clearTimeout(timer)
      timer = setTimeout(() => void refresh(), TIMING.devCsvReload)
    }
    hot.on('tvdash:csv', onCsv)
    return () => {
      clearTimeout(timer)
      // Vitest's hot context has no `off`
      if (typeof hot.off === 'function') hot.off('tvdash:csv', onCsv)
    }
  }, [refresh])

  return <TvDataStoreContext.Provider value={store}>{children}</TvDataStoreContext.Provider>
}
