import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { normalizePath } from '../utils/pageTitle'

const MAX_ENTRIES = 50

// Navigation state for a same-page push that must not scroll to the top
export const KEEP_SCROLL_STATE = { keepScroll: true } as const
const keepsScroll = (state: unknown): boolean =>
  !!state && typeof state === 'object' && (state as { keepScroll?: unknown }).keepScroll === true

// Re-insert (Map order = recency), dropping the oldest past MAX_ENTRIES
function remember(map: Map<string, number>, key: string, top: number): void {
  map.delete(key)
  map.set(key, top)
  if (map.size > MAX_ENTRIES) map.delete(map.keys().next().value as string)
}

// Scroll handling for AppLayout's Content (the scroll container — not window, so React Router's
// ScrollRestoration doesn't apply). Positions are kept per history entry (location.key, not
// pathname: the same /shows twice in history keeps two positions), in memory only (not across
// reloads). Back / Forward (POP) to a known entry restores its position; a replace that only
// changed the query or the path's spelling (Shows search typing, URL correction) leaves the
// scroll alone, and so does a
// same-path push carrying KEEP_SCROLL_STATE; any other navigation starts at the top.
export function useScrollRestoration(scrollRef: RefObject<HTMLElement | null>): void {
  const location = useLocation()
  const navigationType = useNavigationType()
  const positions = useRef(new Map<string, number>())
  const keyRef = useRef(location.key)
  const pathRef = useRef(location.pathname)
  // Pending Back / Forward restore — in a ref, not the effect cleanup, so a same-path REPLACE in the
  // same frame (Shows correcting its URL right after Back) doesn't cancel it
  const restoreRaf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(restoreRaf.current), [])

  // Before paint, so a scroll event fired by the new page's layout is recorded for the new entry
  useLayoutEffect(() => {
    keyRef.current = location.key
  }, [location.key])

  // Record the current entry's position, rAF-throttled. The key is captured at event time, and the
  // write is skipped if the entry changed before the frame (it would store the next page's value).
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    let raf = 0
    const onScroll = () => {
      if (raf) return
      const key = keyRef.current
      raf = requestAnimationFrame(() => {
        raf = 0
        if (key !== keyRef.current) return
        remember(positions.current, key, el.scrollTop)
      })
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      el.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [scrollRef])

  useEffect(() => {
    const el = scrollRef.current
    // Compared normalized: a replace that only fixes the spelling (/Stats/ → /stats, CanonicalPath)
    // is the same page, like a query-only replace
    const samePath = normalizePath(pathRef.current) === normalizePath(location.pathname)
    pathRef.current = location.pathname
    if (!el) return
    if (navigationType === 'REPLACE' && samePath) return
    // A same-page push that opted out (Statistics tab switch: `state: KEEP_SCROLL_STATE`) stays
    // where it is; recorded now, so Back to this entry returns here even without a later scroll
    if (navigationType === 'PUSH' && samePath && keepsScroll(location.state)) {
      remember(positions.current, location.key, el.scrollTop)
      return
    }
    cancelAnimationFrame(restoreRaf.current)
    const saved = navigationType === 'POP' ? positions.current.get(location.key) : undefined
    if (saved == null) {
      el.scrollTo(0, 0)
      return
    }
    // After paint, so the restored page has laid out (poster boxes have fixed aspect ratios)
    restoreRaf.current = requestAnimationFrame(() => el.scrollTo(0, saved))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the history entry; pathname / type change with it
  }, [location.key])
}
