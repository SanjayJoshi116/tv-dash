import { vi } from 'vitest'
import { resetBreakpointStores } from '../utils/breakpointStore'

const WIDTH_QUERY = /\((min|max)-width:\s*(\d+(?:\.\d+)?)px\)/

// jsdom has no matchMedia — a controllable fake (one shared state for every query, except
// `prefers-contrast`, which has its own: off unless `moreContrast` — so a dark stub doesn't also turn
// System into High Contrast), stubbed as a global. Includes the legacy addListener / removeListener
// that antd's Grid.useBreakpoint still calls. Undo with vi.unstubAllGlobals(). The shared breakpoint
// stores are reset, so useBreakpoints reads this stub. `width` (px): `min-width` / `max-width`
// queries answer for that screen width instead of the shared state — a phone is `{ width: 390 }`
// (xs only), which the shared state can't express; `resize(px)` changes it.
export function stubMatchMedia(
  initial = false,
  { moreContrast = false, width }: { moreContrast?: boolean; width?: number } = {}
) {
  resetBreakpointStores()
  let matches = initial
  let contrast = moreContrast
  let viewport = width
  const listeners = new Set<() => void>()
  const add = (_: string, cb: () => void) => {
    listeners.add(cb)
  }
  const remove = (_: string, cb: () => void) => {
    listeners.delete(cb)
  }
  const matchMedia = vi.fn((query: string) => ({
    media: query,
    get matches() {
      if (query.includes('prefers-contrast')) return contrast
      if (viewport != null) {
        const bound = WIDTH_QUERY.exec(query)
        if (bound) {
          const px = Number(bound[2])
          return bound[1] === 'min' ? viewport >= px : viewport <= px
        }
      }
      return matches
    },
    addEventListener: add,
    removeEventListener: remove,
    addListener: (cb: () => void) => add('change', cb),
    removeListener: (cb: () => void) => remove('change', cb),
  }))
  vi.stubGlobal('matchMedia', matchMedia)
  return {
    matchMedia,
    listeners,
    set(next: boolean) {
      matches = next
      listeners.forEach((cb) => cb())
    },
    // Only with `width`: a new screen width, as a window resize would report it
    resize(next: number) {
      viewport = next
      listeners.forEach((cb) => cb())
    },
    setMoreContrast(next: boolean) {
      contrast = next
      listeners.forEach((cb) => cb())
    },
  }
}
