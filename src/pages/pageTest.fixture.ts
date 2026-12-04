// Shared setup for jsdom page tests (renderWithTvData): what antd / the pages need from a browser
// that jsdom lacks. Call stubBrowser() in beforeEach and restoreBrowser() in afterEach.
import { vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import { stubMatchMedia } from '../hooks/matchMedia.fixture'

export function stubBrowser(): void {
  localStorage.clear()
  // antd's Grid.useBreakpoint (legacy addListener included)
  stubMatchMedia(false)
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
  // Content scroll reset / restoration; the quick switcher's active row
  Element.prototype.scrollTo = () => {}
  Element.prototype.scrollIntoView = () => {}
}

export function restoreBrowser(): void {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
}
