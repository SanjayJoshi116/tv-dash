import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate, type NavigateOptions } from 'react-router-dom'
import type { AppTo } from './paths'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { normalizePath } from '../utils/pageTitle'

// Navigation with typed targets (v0.4.152): the one place app code reaches useNavigate (lint-fenced).
// -1 = browser Back (Show Detail's back button)
export type Go = (to: AppTo | -1, options?: NavigateOptions) => void

// A page change cross-fades (the browser's default View Transition, through React Router's
// `viewTransition`; an instant swap where unsupported): only when the path changes — a query-only
// change (filters, tabs) stays instant — and never under reduced motion, read per navigation.
// Back (-1) asks for nothing; React Router replays an animated navigation in reverse on Back /
// Forward by itself (it remembers them; not configurable).
const pathnameOf = (to: AppTo): string => (typeof to === 'string' ? to : to.pathname)

export function useGo(): Go {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const reducedMotion = usePrefersReducedMotion()
  // Read at call time, so `go` keeps one identity across navigations (memoized callers)
  const current = useRef({ pathname, reducedMotion })
  useEffect(() => {
    current.current = { pathname, reducedMotion }
  })
  return useCallback(
    (to: AppTo | -1, options?: NavigateOptions) => {
      if (to === -1) return void navigate(-1)
      const { pathname: from, reducedMotion: still } = current.current
      const changesPage = normalizePath(pathnameOf(to)) !== normalizePath(from)
      void navigate(to, { viewTransition: changesPage && !still, ...options })
    },
    [navigate]
  )
}

// The canonical-URL replace (routes/CanonicalPath.tsx) — not for app navigation: its pathname is
// untyped because it is the current URL's own spelling fixed (canonicalPath) or an alias's target
// (a table path). Replaces the entry, keeps the query, hash and state.
// One identity across query changes (CanonicalPath's effect re-runs on the pathname only): the
// query / hash / state are read at call time. Updated in a layout effect, which runs before the
// caller's own layout effect (declared after this hook) in the same commit.
export function useReplacePath(): (pathname: string) => void {
  const navigate = useNavigate()
  const { search, hash, state } = useLocation()
  const rest = useRef({ search, hash, state })
  useLayoutEffect(() => {
    rest.current = { search, hash, state }
  })
  return useCallback(
    (pathname: string) => {
      const { search: q, hash: h, state: st } = rest.current
      void navigate({ pathname, search: q, hash: h }, { replace: true, state: st })
    },
    [navigate]
  )
}
