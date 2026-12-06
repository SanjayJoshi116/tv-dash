import { Activity, lazy, Suspense, useEffect, useMemo, useState, type ComponentType } from 'react'
import {
  UNSAFE_LocationContext,
  useLocation,
  useNavigationType,
  type Location,
} from 'react-router-dom'
import { PAGES, type PageKey, type PageRow } from './pages'
import { matchPage } from './matchPage'
import { PAGE_LOADERS, loadedPage } from './pageLoaders'
import { KeptPageBoundary } from '../components/RouteErrors'

// Keep the list alive behind Show Detail (keep-list-alive): a `keepAlive` page (Dashboard, Shows)
// always renders through this tree, never the router's <Outlet>. Opening a child page (a show)
// from it hides it (<Activity mode="hidden">: state kept, effects unmounted — no hotkeys, URL
// writes or timers — DOM display: none) instead of unmounting it, so Back shows the very instance
// the user left, even the first time. One kept page at a time; going anywhere but a child page
// (another show) or back to it drops it.
//
// The kept page reads its own location (a location context of its kept URL): while hidden it keeps
// its `?…` although the address is /shows/12; while visible that is the live location. A plain
// context, not a descendant <Routes location> — React Router warns about descendant <Routes>
// under a pathless layout route, and the page is picked from the table anyway.

// Off switch: false = the router's outlet only (no kept page)
export const KEEP_LIST_ALIVE = true

const rowAt = (l: Pick<Location, 'pathname'>): PageRow | undefined => matchPage(l.pathname)?.row
const keepsAlive = (row: PageRow | undefined): boolean => row != null && 'keepAlive' in row
const isChild = (row: PageRow | undefined): boolean => row != null && 'parent' in row

type Loc = Pick<Location, 'pathname' | 'key'>

// The kept page: its location, and the visit it belongs to (the entry key it started at). A new
// visit is a new page instance; the same visit is the same instance.
export interface Kept<L extends Loc = Location> {
  location: L
  visit: string
}

// The kept page for the first location (a reload / deep link onto a keepAlive page keeps it at once)
export const initialKept = <L extends Loc>(location: L): Kept<L> | null =>
  keepsAlive(rowAt(location)) ? { location, visit: location.key } : null

// The kept page after a navigation `prev` → `next` (pure; unit-tested):
// - to a keepAlive page: back to the kept entry → as kept; the kept page was the visible one and
//   stays on its own page (filters, paging, search typing) → same visit, live location; anything
//   else (another keepAlive page, a fresh visit from Show Detail) → a new visit
// - to a child page: keep what is kept (open a show, another show, Back to an earlier show)
// - anything else (another page) → none
export function nextKept<L extends Loc>(kept: Kept<L> | null, prev: L, next: L): Kept<L> | null {
  const nextRow = rowAt(next)
  if (keepsAlive(nextRow)) {
    if (kept && next.key === kept.location.key) return kept
    if (kept && prev.key === kept.location.key && nextRow === rowAt(kept.location))
      return { location: next, visit: kept.visit }
    return { location: next, visit: next.key }
  }
  return kept && isChild(nextRow) ? kept : null
}

// The kept page for the current location, and whether it is the visible page. Derived during
// render (pure), committed in an effect — so the render that sees a new location already knows
// whether to show the kept page or the outlet (never both).
export function useKeptPage(): { kept: Kept | null; visible: boolean } {
  const location = useLocation()
  const [state, setState] = useState<{ kept: Kept | null; at: Location }>(() => ({
    kept: KEEP_LIST_ALIVE ? initialKept(location) : null,
    at: location,
  }))
  // No memo: nextKept is cheap and returns one of its inputs when nothing changes
  const kept =
    !KEEP_LIST_ALIVE || state.at.key === location.key
      ? state.kept
      : nextKept(state.kept, state.at, location)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- commits the transition derived above (pure, StrictMode-safe); a render-time update would run twice
    if (state.at.key !== location.key) setState({ kept, at: location })
  }, [state.at.key, location, kept])
  return { kept, visible: kept != null && kept.location.key === location.key }
}

// Each keepAlive page through React.lazy over the one loader table (pageLoaders.ts), for the case
// its module isn't loaded yet (a reload onto it: the router loads it at the same time)
const LAZY_PAGES = new Map<PageKey, ComponentType>(
  PAGES.filter(keepsAlive).map((p) => [p.page, lazy(PAGE_LOADERS[p.page])])
)

// One page instance: rendered synchronously when its module is loaded (the usual case — the
// router's route `lazy` or a prefetch loaded it), else through React.lazy with the page's skeleton
// (the router's HydrateFallback, which the hidden outlet can't show). Decided once per instance,
// so it never switches between the two (a switch would remount the page).
function KeptRoutePage({ row }: { row: PageRow }) {
  const [Loaded] = useState(() => loadedPage(row.page))
  // Also read once (react-hooks/static-components: a component looked up during render is
  // taken for one created during render, though LAZY_PAGES is module-level)
  const [Lazy] = useState(() => LAZY_PAGES.get(row.page))
  if (Loaded) return <Loaded />
  const Skeleton = row.skeleton
  return Lazy ? (
    <Suspense fallback={<Skeleton />}>
      <Lazy />
    </Suspense>
  ) : null
}

export function KeptPage({ kept, visible }: { kept: Kept; visible: boolean }) {
  const navigationType = useNavigationType()
  const context = useMemo(
    () => ({ location: kept.location, navigationType }),
    [kept.location, navigationType]
  )
  const row = rowAt(kept.location)
  if (!row || !keepsAlive(row)) return null
  return (
    <Activity mode={visible ? 'visible' : 'hidden'}>
      <UNSAFE_LocationContext.Provider value={context}>
        {/* The pages route's error, in the layout (the kept page is outside that route) */}
        <KeptPageBoundary resetKey={kept.location.key}>
          <KeptRoutePage key={row.page} row={row} />
        </KeptPageBoundary>
      </UNSAFE_LocationContext.Provider>
    </Activity>
  )
}
