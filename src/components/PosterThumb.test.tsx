// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { PosterThumb } from './PosterThumb'
import { makeSeries } from '../utils/series.fixture'
import { stubMatchMedia } from '../hooks/matchMedia.fixture'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const POSTER = 'https://image.tmdb.org/t/p/w500/abc.jpg'
const thumb = (posterUrl: string | null, iconSize = 28) =>
  render(
    <PosterThumb
      series={makeSeries({ name: 'Harbor Lights', genres: ['Drama'], posterUrl })}
      width={60}
      height={90}
      iconSize={iconSize}
      bg="#1a1a2e"
    />
  )
const placeholder = (c: HTMLElement) => c.querySelector<HTMLElement>('[data-poster-placeholder]')

describe('PosterThumb', () => {
  it('no poster → the initials placeholder, letters hidden from assistive tech', () => {
    stubMatchMedia(false)
    const { container } = thumb(null)
    const p = placeholder(container)
    expect(p?.textContent).toBe('HL')
    expect(p?.querySelector('[aria-hidden="true"]')?.textContent).toBe('HL')
    expect(p?.style.background).toContain('linear-gradient')
  })

  it('a small thumbnail shows one initial', () => {
    stubMatchMedia(false)
    expect(placeholder(thumb(null, 12).container)?.textContent).toBe('H')
  })

  it('a poster that fails to load → the placeholder', () => {
    stubMatchMedia(false)
    const { container } = thumb(POSTER)
    const img = container.querySelector('img')
    expect(img).toBeTruthy()
    fireEvent.error(img!)
    expect(container.querySelector('img')).toBeNull()
    expect(placeholder(container)?.textContent).toBe('HL')
  })

  it('fades in on load; decodes asynchronously', () => {
    stubMatchMedia(false) // reduced motion off
    const { container } = thumb(POSTER)
    const img = container.querySelector('img')!
    expect(img.getAttribute('decoding')).toBe('async')
    expect(img.style.opacity).toBe('0')
    expect(img.style.transition).toContain('opacity')
    fireEvent.load(img)
    expect(img.style.opacity).toBe('1')
  })

  it('reduced motion: visible at once, no fade', () => {
    stubMatchMedia(true) // every query matches → reduced motion on
    const img = thumb(POSTER).container.querySelector('img')!
    expect(img.style.opacity).toBe('1')
    expect(img.style.transition).toBe('none')
  })

  it('a cached (already complete) image is visible without a load event', () => {
    stubMatchMedia(false)
    const complete = vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true)
    const width = vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(500)
    try {
      const img = thumb(POSTER).container.querySelector('img')!
      expect(img.style.opacity).toBe('1')
    } finally {
      complete.mockRestore()
      width.mockRestore()
    }
  })
})
