import { useLayoutEffect } from 'react'
import { useLocation, type RouteObject } from 'react-router-dom'
import { PAGES } from './pages'
import { canonicalPath } from './matchPage'
import { useReplacePath } from './useGo'

// One spelling per page URL (canonical-urls): a path that matches a page only after ignoring
// letter case or trailing slashes (/Stats/, /Shows/12/) is replaced by its canonical spelling —
// no history entry, query / hash / state kept. Paths that match no page are left alone (the
// not-found page). Paths are basename-relative, so a sub-path deploy keeps its base as
// configured. In a layout effect: the address changes before the frame is painted.
export function CanonicalPath() {
  const { pathname } = useLocation()
  const replace = useReplacePath()
  useLayoutEffect(() => {
    const canonical = canonicalPath(pathname)
    if (canonical != null && canonical !== pathname) replace(canonical)
  }, [pathname, replace])
  return null
}

// An alias (a PAGES row's `aliases`) → its page's path, replacing the entry (Back skips the alias),
// query and hash kept. An element, not a loader `redirect`: a loader's request has no hash.
function AliasRedirect({ to }: { to: string }) {
  const replace = useReplacePath()
  useLayoutEffect(() => replace(to), [replace, to])
  return null
}

// The alias routes, from the table (App's page routes, after the pages)
export const ALIAS_ROUTES: RouteObject[] = PAGES.flatMap((p) =>
  'aliases' in p
    ? p.aliases.map((alias) => ({ path: alias, element: <AliasRedirect to={p.path} /> }))
    : []
)
