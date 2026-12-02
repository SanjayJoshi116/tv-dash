import { useOnVisible } from './useOnVisible'

export const REFRESH_ON_VISIBLE_MIN_AGE_MS = 30_000

interface Options {
  // Background reload (useTvDataSource's refresh — dedupes a running one itself)
  refresh: () => Promise<boolean>
  // Only once data is shown: never during the first load or on the error screen
  enabled: boolean
  loadedAt: number | null
}

// Coming back to the tab with data at least REFRESH_ON_VISIBLE_MIN_AGE_MS old refreshes it in the
// background — rows appended by series-search.py show up without pressing Refresh data.
// A failure is ignored (the data stays; the header button is the explicit path). Skipped offline.
export function useRefreshOnVisible({ refresh, enabled, loadedAt }: Options) {
  useOnVisible(() => {
    if (!enabled || loadedAt == null || !navigator.onLine) return
    if (Date.now() - loadedAt < REFRESH_ON_VISIBLE_MIN_AGE_MS) return
    void refresh()
  })
}
