import { useOnVisible } from './useOnVisible'
import { TIMING } from '../constants/motion'

interface Options {
  // Background reload (the data store's refresh — dedupes a running one itself)
  refresh: () => Promise<boolean>
  // Only once data is shown: never during the first load or on the error screen
  enabled: boolean
  loadedAt: number | null
}

// Coming back to the tab with data at least TIMING.refreshOnVisibleMinAge old refreshes it in the
// background — rows appended by series-search.py show up without pressing Refresh data.
// A failure is ignored (the data stays; the header button is the explicit path). Skipped offline.
export function useRefreshOnVisible({ refresh, enabled, loadedAt }: Options) {
  useOnVisible(() => {
    if (!enabled || loadedAt == null || !navigator.onLine) return
    if (Date.now() - loadedAt < TIMING.refreshOnVisibleMinAge) return
    void refresh()
  })
}
