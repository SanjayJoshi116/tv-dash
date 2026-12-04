// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { clearPosterColorCache, usePosterColor } from './usePosterColor'

// A controllable Image: tests fire load / error themselves
class FakeImage {
  static instances: FakeImage[] = []
  crossOrigin: string | null = null
  decoding = ''
  src = ''
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor() {
    FakeImage.instances.push(this)
  }
}

// Canvas pixels: one solid color, or a SecurityError (tainted canvas)
let canvasMode: 'blue' | 'red' | 'tainted' = 'blue'
const COLORS = { blue: [30, 60, 200], red: [220, 20, 40] }

beforeEach(() => {
  FakeImage.instances = []
  canvasMode = 'blue'
  clearPosterColorCache()
  vi.stubGlobal('Image', FakeImage)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => ({
    drawImage: () => {},
    getImageData: () => {
      if (canvasMode === 'tainted') throw new DOMException('tainted', 'SecurityError')
      const [r, g, b] = COLORS[canvasMode]
      return {
        data: Uint8ClampedArray.from(Array.from({ length: 24 * 36 }, () => [r, g, b, 255]).flat()),
      }
    },
  })) as unknown as HTMLCanvasElement['getContext'])
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const POSTER = 'https://image.tmdb.org/t/p/w500/a.jpg'
const OTHER = 'https://image.tmdb.org/t/p/w500/b.jpg'

describe('usePosterColor', () => {
  it('loads the small TMDB rendition with crossOrigin and returns its color', () => {
    const { result } = renderHook(() => usePosterColor(POSTER))
    expect(result.current).toBeNull()
    const img = FakeImage.instances[0]
    expect(img!.crossOrigin).toBe('anonymous')
    expect(img!.src).toBe('https://image.tmdb.org/t/p/w92/a.jpg')
    act(() => img!.onload?.())
    expect(result.current).toBe('#1e3cc8')
  })

  it('a tainted canvas (SecurityError) → null', () => {
    canvasMode = 'tainted'
    const { result } = renderHook(() => usePosterColor(POSTER))
    act(() => FakeImage.instances[0]!.onload?.())
    expect(result.current).toBeNull()
  })

  it('a load error → null', () => {
    const { result } = renderHook(() => usePosterColor(POSTER))
    act(() => FakeImage.instances[0]!.onerror?.())
    expect(result.current).toBeNull()
  })

  it('no URL → null, nothing loaded', () => {
    const { result } = renderHook(() => usePosterColor(''))
    expect(result.current).toBeNull()
    expect(FakeImage.instances).toHaveLength(0)
  })

  it("a URL change ignores the previous poster's late result", () => {
    const { result, rerender } = renderHook(({ url }) => usePosterColor(url), {
      initialProps: { url: POSTER },
    })
    const first = FakeImage.instances[0]
    rerender({ url: OTHER })
    // The old image's handlers were detached on cleanup
    expect(first!.onload).toBeNull()
    expect(result.current).toBeNull()
    canvasMode = 'red'
    act(() => FakeImage.instances[1]!.onload?.())
    expect(result.current).toBe('#dc1428')
  })

  it('a cached poster is returned at once without loading again', () => {
    const first = renderHook(() => usePosterColor(POSTER))
    act(() => FakeImage.instances[0]!.onload?.())
    first.unmount()
    const { result } = renderHook(() => usePosterColor(POSTER))
    expect(result.current).toBe('#1e3cc8')
    expect(FakeImage.instances).toHaveLength(1)
  })
})
