import { useEffect, useState } from 'react'

export const COUNT_UP_MS = 600

// Ease-out cubic: fast start, gentle landing on the exact value
const easeOut = (t: number) => 1 - (1 - t) ** 3

// A number that counts from 0 to `target` once, the first time a tile is shown (rAF, ~600ms).
// Disabled (reduced motion / non-numeric value) → `target` at once. After the first run a later
// target jumps straight there — no replay when a scope or theme changes.
export function useCountUp(target: number, enabled: boolean): number {
  // Latched: once finished (or never enabled at mount) it stays finished
  const [finished, setFinished] = useState(!enabled)
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (finished) return
    let frame = 0
    let start: number | null = null
    const step = (now: number) => {
      start ??= now
      const t = Math.min(1, (now - start) / COUNT_UP_MS)
      setValue(target * easeOut(t))
      if (t < 1) frame = requestAnimationFrame(step)
      else setFinished(true)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, finished])

  // Finished, or disabled meanwhile (reduced motion switched on): the exact current target
  return finished || !enabled ? target : value
}
