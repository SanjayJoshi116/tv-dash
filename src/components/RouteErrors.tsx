import { Component, useEffect, type ReactNode } from 'react'
import { Button } from 'antd'
import { HomeOutlined } from '@ant-design/icons'
import { Outlet, useRouteError } from 'react-router-dom'
import { ErrorState } from './ErrorState'
import { LoadingState } from './LoadingState'
import { errorMessage } from '../utils/errorMessage'
import { isChunkLoadError, shouldAutoReload } from '../utils/chunkReload'
import { activateWaitingServiceWorker } from '../utils/serviceWorker'
import { useGo } from '../routes/useGo'

const defaultReload = () => window.location.reload()

// One guard decision per thrown error: StrictMode renders / runs effects twice, and a second
// shouldAutoReload() call inside the window would say no (no reload at all)
const autoReloadDecisions = new WeakMap<object, boolean>()
function decideAutoReload(error: unknown): boolean {
  // Offline, a failed import isn't a stale deploy, and a reload would land on the browser's offline
  // page: show the in-layout error (Retry) instead
  if (!isChunkLoadError(error) || navigator.onLine === false) return false
  if (typeof error !== 'object' || error === null) return shouldAutoReload(Date.now())
  let decision = autoReloadDecisions.get(error)
  if (decision === undefined) {
    decision = shouldAutoReload(Date.now())
    autoReloadDecisions.set(error, decision)
  }
  return decision
}

interface PageErrorProps {
  // Injectable for tests (jsdom's location.reload can't be stubbed)
  reload?: () => void
}

// Pages route errorElement: a page that failed to render or whose code failed to load. Rendered
// inside AppLayout's <Outlet />, so the shell stays usable; the data router clears it on the next
// navigation (new location). Stale page code after a deploy (chunk load error) reloads the tab
// once by itself — a waiting service worker activated first, so the new build is what loads; a
// second failure within the guard window shows the error (no loop). Render errors never reload.
export function PageError(props: PageErrorProps) {
  return <PageErrorView error={useRouteError()} {...props} />
}

// The page error itself, for the route errorElement above and the kept page's boundary below
export function PageErrorView({
  error,
  reload = defaultReload,
}: PageErrorProps & { error: unknown }) {
  const go = useGo()
  const autoReload = decideAutoReload(error)
  useEffect(() => {
    if (!autoReload) return
    let cancelled = false
    void activateWaitingServiceWorker().then(() => {
      if (!cancelled) reload()
    })
    return () => {
      cancelled = true
    }
  }, [autoReload, reload])

  if (autoReload) return <LoadingState tip="Updating…" />
  return (
    <ErrorState
      message="Something went wrong loading this page"
      description={errorMessage(error)}
      onRetry={reload}
      copyable
      actions={
        <Button size="small" icon={<HomeOutlined />} onClick={() => go('/')}>
          Go to Dashboard
        </Button>
      }
    />
  )
}

// React Router's boundary only shows the errorElement for `error !== undefined` — a page doing
// `throw undefined` would loop past it up to the recovery screen. This guard rethrows it as an
// Error so the route boundary above catches it. No reset logic: while the errorElement shows, the
// guard is unmounted, and the next navigation mounts a fresh one.
class UndefinedThrowGuard extends Component<
  { children: ReactNode },
  { caught: boolean; error: unknown }
> {
  state = { caught: false, error: undefined as unknown }

  static getDerivedStateFromError(error: unknown) {
    return { caught: true, error }
  }

  render() {
    if (this.state.caught)
      throw this.state.error === undefined ? new Error(errorMessage(undefined)) : this.state.error
    return this.props.children
  }
}

// The kept page's boundary (routes/KeptPage.tsx): a keepAlive page renders outside the pages route
// (beside AppLayout's <Outlet>), so its render / code-load errors get the same in-layout page
// error here — the shell stays usable — instead of the root recovery screen. Cleared when the kept
// page's location changes (the next navigation), like the route errorElement. `throw undefined`
// is shown as an Error too.
export class KeptPageBoundary extends Component<
  { resetKey: string; children: ReactNode },
  { caught: boolean; error: unknown; resetKey: string }
> {
  state = { caught: false, error: undefined as unknown, resetKey: this.props.resetKey }

  static getDerivedStateFromError(error: unknown) {
    return { caught: true, error }
  }

  static getDerivedStateFromProps(
    props: { resetKey: string },
    state: { resetKey: string }
  ): { caught: boolean; error: unknown; resetKey: string } | null {
    return props.resetKey !== state.resetKey
      ? { caught: false, error: undefined, resetKey: props.resetKey }
      : null
  }

  render() {
    if (!this.state.caught) return this.props.children
    const { error } = this.state
    return (
      <PageErrorView error={error === undefined ? new Error(errorMessage(undefined)) : error} />
    )
  }
}

// Element of the pathless route that holds every page (App.tsx)
export function PagesOutlet() {
  return (
    <UndefinedThrowGuard>
      <Outlet />
    </UndefinedThrowGuard>
  )
}

// Layout-route errorElement: the shell itself (AppLayout) failed. Rethrow so RootErrorBoundary —
// outside the router, plain elements, reload / reset — shows its recovery screen instead of
// React Router's default error page.
export function RootRouteError(): never {
  throw useRouteError()
}
