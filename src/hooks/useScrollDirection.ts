import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { TIMING } from '../constants/motion'

export interface ScrollDirectionOptions {
  // Scroll deltas within ±threshold px keep the current state (jitter, momentum tails)
  threshold?: number
  // Always visible this close to the top
  topZone?: number
  // When mounted on an already-scrolled container, ignore scroll events this long: entering a layout
  // (e.g. mobile) reflows it and browser scroll anchoring fires large positive deltas that aren't
  // the user scrolling down. A container at scrollTop 0 reacts at once.
  ignoreMs?: number
  // A change of this value (e.g. the pathname) shows it again
  resetKey?: unknown
}

// Visible while scrolling up / near the top, hidden while scrolling down — BottomNav's auto-hide.
// Returns [visible, show]: `show()` forces it visible (e.g. a tap that scrolls to the top). State is
// set only on an actual change, so a scroll re-renders the caller only when visibility flips.
export function useScrollDirection(
  ref: RefObject<HTMLElement | null>,
  {
    threshold = 8,
    topZone = 24,
    ignoreMs = TIMING.scrollAnchorGuard,
    resetKey,
  }: ScrollDirectionOptions = {}
): [boolean, () => void] {
  const [visible, setVisible] = useState(true)
  const lastScrollY = useRef(0)
  // Mirrors `visible` so the scroll handler only calls setState on an actual change
  const visibleRef = useRef(true)

  const show = useCallback(() => {
    visibleRef.current = true
    setVisible(true)
  }, [])

  // Always visible again after `resetKey` changes (a navigation). Tried the "adjust state during
  // render" alternative to satisfy react-hooks/set-state-in-effect — React's documented pattern — but
  // it misbehaves under React.StrictMode here (confirmed via a debug trace: it oscillates and settles
  // on the wrong value). A plain effect is what's correct.
  useEffect(() => {
    visibleRef.current = true
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisible(true)
    lastScrollY.current = ref.current?.scrollTop ?? 0
  }, [resetKey, ref])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    lastScrollY.current = el.scrollTop
    const ignoreUntil = el.scrollTop > 0 ? performance.now() + ignoreMs : 0
    const handleScroll = () => {
      const y = el.scrollTop
      if (performance.now() < ignoreUntil) {
        lastScrollY.current = y
        return
      }
      const delta = y - lastScrollY.current
      const next =
        y < topZone || delta < -threshold ? true : delta > threshold ? false : visibleRef.current
      if (next !== visibleRef.current) {
        visibleRef.current = next
        setVisible(next)
      }
      lastScrollY.current = y
    }
    el.addEventListener('scroll', handleScroll, { passive: true })
    return () => el.removeEventListener('scroll', handleScroll)
  }, [ref, threshold, topZone, ignoreMs])

  return [visible, show]
}
