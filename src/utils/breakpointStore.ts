import { BREAKPOINTS, type Breakpoint, type Screens } from './responsiveColumns'
import { shallowEqual } from './shallowEqual'

// One media query per breakpoint (built from antd's token by useBreakpoints)
export type BreakpointQueries = Record<Breakpoint, string>

export interface BreakpointStore {
  subscribe(onChange: () => void): () => void
  getSnapshot(): Screens
}

export const NO_SCREENS: Screens = Object.freeze({ xs: false, sm: false, md: false, lg: false, xl: false, xxl: false })

const NO_MATCH_MEDIA_STORE: BreakpointStore = { subscribe: () => () => {}, getSnapshot: () => NO_SCREENS }

type MatchMedia = (query: string) => MediaQueryList

// One shared set of MediaQueryLists for every consumer: each list is created once (on first
// read), one `change` listener per list while anyone is subscribed, and the snapshot is one
// frozen object, replaced only when a breakpoint flips — so consumers re-render only on a flip
// and no render calls matchMedia.
export function createBreakpointStore(queries: BreakpointQueries, matchMedia: MatchMedia): BreakpointStore {
  let lists: (readonly [Breakpoint, MediaQueryList])[] | null = null
  let snapshot: Screens | null = null
  const listeners = new Set<() => void>()

  const getLists = () => (lists ??= BREAKPOINTS.map(bp => [bp, matchMedia(queries[bp])] as const))

  // Re-read the lists; a new object only when something changed. True when it did.
  const refresh = (): boolean => {
    const next = Object.fromEntries(getLists().map(([bp, mql]) => [bp, mql.matches])) as Screens
    if (snapshot && shallowEqual(snapshot, next)) return false
    snapshot = Object.freeze(next)
    return true
  }

  const onChange = () => {
    if (refresh()) listeners.forEach(l => l())
  }

  return {
    subscribe(listener) {
      if (listeners.size === 0) {
        getLists().forEach(([, mql]) => mql.addEventListener('change', onChange))
        // A flip while nobody listened: React compares getSnapshot() after subscribing
        refresh()
      }
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) getLists().forEach(([, mql]) => mql.removeEventListener('change', onChange))
      }
    },
    getSnapshot() {
      // Without listeners nothing keeps the snapshot current — re-read (no matchMedia call)
      if (listeners.size === 0 || snapshot === null) refresh()
      return snapshot as Screens
    },
  }
}

// One store per matchMedia function (tests re-stub it) and query set
const stores = new WeakMap<MatchMedia, Map<string, BreakpointStore>>()

export function getBreakpointStore(queries: BreakpointQueries): BreakpointStore {
  const mm = typeof window !== 'undefined' ? (window.matchMedia as MatchMedia | undefined) : undefined
  if (typeof mm !== 'function') return NO_MATCH_MEDIA_STORE
  let byQueries = stores.get(mm)
  if (!byQueries) stores.set(mm, (byQueries = new Map()))
  const key = BREAKPOINTS.map(bp => queries[bp]).join('|')
  let store = byQueries.get(key)
  if (!store) {
    store = createBreakpointStore(queries, q => mm.call(window, q))
    byQueries.set(key, store)
  }
  return store
}
