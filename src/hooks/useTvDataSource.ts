import { useEffect, useState, useSyncExternalStore } from 'react'
import type { TvDataState } from '../context/useTvDataContext'
import { createTvDataStore, type TvDataStore } from '../data/tvDataStore'

export { MAX_LOCAL_CSV_BYTES } from '../data/tvDataStore'

// The TV data state of a store this component owns: started on mount, stopped on unmount (actions
// become no-ops, loads in flight stale), started again by StrictMode's remount. The app itself uses
// the page-wide store (getAppTvDataStore, started in main.tsx) through TvDataProvider; this hook gives
// one component — and the data-layer tests — a store of its own with the same behavior.
export function useTvDataSource(): TvDataState {
  const [store] = useState<TvDataStore>(createTvDataStore)
  useEffect(() => {
    store.start()
    return () => store.stop()
  }, [store])
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
}
