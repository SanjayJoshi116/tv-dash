import { useCallback, useSyncExternalStore } from 'react'

const hasMatchMedia = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'

// One MediaQueryList per query (and per matchMedia: a test's stub replaces it), shared by every
// caller — many components read the same query (reduced motion: every ShowLink), and a snapshot
// read is then a property read, not a new matchMedia() parse
let lists: { matchMedia: typeof window.matchMedia; byQuery: Map<string, MediaQueryList> } | null =
  null
function mediaList(query: string): MediaQueryList | null {
  if (!hasMatchMedia()) return null
  if (lists?.matchMedia !== window.matchMedia)
    lists = { matchMedia: window.matchMedia, byQuery: new Map() }
  let mql = lists.byQuery.get(query)
  if (!mql) {
    mql = window.matchMedia(query)
    lists.byQuery.set(query, mql)
  }
  return mql
}

// Live `matchMedia(query).matches`. useSyncExternalStore (not effect + setState) so it never
// trips react-hooks/set-state-in-effect or StrictMode double-render issues.
// No matchMedia (SSR, old jsdom) → always false.
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = mediaList(query)
      if (!mql) return () => {}
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    },
    [query]
  )
  const getSnapshot = () => mediaList(query)?.matches ?? false
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}
