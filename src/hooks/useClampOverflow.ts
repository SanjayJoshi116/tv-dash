import { useEffect, useState, type RefObject } from 'react'

// Whether a line-clamped element actually truncates its content — depends on its width, not the
// character count, so it's measured: a ResizeObserver fires once on observe, then on every size
// change. `enabled: false` (e.g. the text is expanded, the clamp is off) stops observing and keeps the
// last answer. `contentKey` (the text) re-checks when the content changes. No ResizeObserver → false.
export function useClampOverflow(
  ref: RefObject<HTMLElement | null>,
  { enabled = true, contentKey }: { enabled?: boolean; contentKey?: unknown } = {},
): boolean {
  const [overflows, setOverflows] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => setOverflows(el.scrollHeight > el.clientHeight + 1))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, enabled, contentKey])
  return overflows
}
