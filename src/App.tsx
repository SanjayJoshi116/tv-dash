import { useEffect, useState } from 'react'
import { createBrowserRouter, RouterProvider, type RouteObject } from 'react-router-dom'
import { AppThemeProvider } from './ThemeContext'
import { TvDataProvider } from './context/TvDataProvider'
import { PersonalProvider } from './context/PersonalProvider'
import { AppLayout } from './components/AppLayout'
import { PageError, PagesOutlet, RootRouteError } from './components/RouteErrors'
import { NotFoundPage } from './pages/NotFoundPage'
import { lazyPage, prefetchAllWhenIdle } from './routes/pageLoaders'
import { PAGES } from './routes/pages'
import { ALIAS_ROUTES } from './routes/CanonicalPath'
import { BASE_PATH } from './constants/paths'

// HydrateFallback = first load only (the matched page's code isn't there yet); later
// navigations keep the current page on screen while the next one loads (NavProgress)
// HydrateFallback is the page's skeleton (shaped like it), not a spinner
const page = (p: (typeof PAGES)[number]) => ({
  lazy: lazyPage(p.page),
  HydrateFallback: p.skeleton,
})

const ROUTES: RouteObject[] = [
  {
    element: <AppLayout />,
    errorElement: <RootRouteError />,
    children: [
      {
        // Pathless: one error boundary for every page, inside the layout. Pages have none of
        // their own, so their errors (render or failed code load) land here.
        element: <PagesOutlet />,
        errorElement: <PageError />,
        children: [
          ...PAGES.map((p) => ({ path: p.path, ...page(p) })),
          // /statistics → /stats, … (the table's aliases; replace, query + hash kept)
          ...ALIAS_ROUTES,
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
]

export default function App() {
  // Warm every page chunk at idle (skipped under Data Saver / 2G — see pageLoaders.ts)
  useEffect(() => prefetchAllWhenIdle(), [])
  // Per mount, not module-level: the router reads window.location when created (App.test
  // pushState's before each render). basename = Vite's base ('' at the root → none), so routes,
  // links and useLocation() stay base-relative under a sub-path deploy.
  // Created in an effect (not a useState initializer) so every router made is also disposed — it
  // subscribes to popstate and starts the matched page's lazy load on creation. StrictMode's
  // mount → unmount → mount disposes the first; App unmount (tests) disposes the live one.
  const [router, setRouter] = useState<ReturnType<typeof createBrowserRouter> | null>(null)
  useEffect(() => {
    const created = createBrowserRouter(ROUTES, BASE_PATH ? { basename: BASE_PATH } : {})
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the router is an external object with a lifecycle (dispose), not derived state
    setRouter(created)
    return () => created.dispose()
  }, [])

  return (
    <AppThemeProvider>
      <TvDataProvider>
        {/* One commit without the shell before the router exists; the boot script has already
            painted the theme background */}
        <PersonalProvider>{router && <RouterProvider router={router} />}</PersonalProvider>
      </TvDataProvider>
    </AppThemeProvider>
  )
}
