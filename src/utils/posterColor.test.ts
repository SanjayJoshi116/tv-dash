import { describe, expect, it } from 'vitest'
import { theme as antTheme } from 'antd'
import { antdThemeConfig } from '../antdTheme'
import { THEMES } from '../themes'
import { THEME_NAMES } from '../types/theme'
import { contrastRgb, hslToHex, parseHex, type Rgb } from './color'
import {
  HERO_TEXT_ALPHAS,
  TINT_START,
  dominantColor,
  heroTextBase,
  mixHex,
  smallPosterUrl,
  tintBackground,
} from './posterColor'

// RGBA bytes: `n` pixels of one color
const pixels = (n: number, [r, g, b]: Rgb, a = 255) =>
  Array.from({ length: n }, () => [r, g, b, a]).flat()

// Contrast of text (base at alpha) composited over bg — what the hero renders
const textContrast = (bgHex: string, textHex: string, alpha: number) => {
  const bg = parseHex(bgHex) as Rgb
  const t = parseHex(textHex) as Rgb
  const over: Rgb = [
    bg[0] + (t[0] - bg[0]) * alpha,
    bg[1] + (t[1] - bg[1]) * alpha,
    bg[2] + (t[2] - bg[2]) * alpha,
  ]
  return contrastRgb(over, bg)
}

describe('smallPosterUrl', () => {
  it('rewrites only TMDB sized URLs to w92', () => {
    expect(smallPosterUrl('https://image.tmdb.org/t/p/w500/abc.jpg')).toBe(
      'https://image.tmdb.org/t/p/w92/abc.jpg'
    )
    expect(smallPosterUrl('https://image.tmdb.org/t/p/w1280/x.png')).toBe(
      'https://image.tmdb.org/t/p/w92/x.png'
    )
    expect(smallPosterUrl('https://image.tmdb.org/t/p/original/abc.jpg')).toBe(
      'https://image.tmdb.org/t/p/original/abc.jpg'
    )
    expect(smallPosterUrl('https://example.com/t/p/w500/abc.jpg')).toBe(
      'https://example.com/t/p/w500/abc.jpg'
    )
    expect(smallPosterUrl('http://image.tmdb.org/t/p/w500/abc.jpg')).toBe(
      'http://image.tmdb.org/t/p/w500/abc.jpg'
    )
  })
})

describe('dominantColor', () => {
  it('a solid color → that color', () => {
    expect(dominantColor(pixels(50, [30, 60, 200]))).toBe('#1e3cc8')
  })

  it('greyscale, near-black / near-white or transparent → null', () => {
    expect(dominantColor(pixels(50, [128, 128, 128]))).toBeNull()
    expect(dominantColor([...pixels(20, [5, 5, 10]), ...pixels(20, [250, 250, 245])])).toBeNull()
    expect(dominantColor(pixels(50, [200, 30, 30], 0))).toBeNull()
    expect(dominantColor([])).toBeNull()
  })

  it('saturation weighting: a smaller vivid area beats a larger dull one', () => {
    const dull = pixels(60, [120, 100, 95]) // s ≈ 0.12 → skipped
    const muted = pixels(60, [140, 110, 100]) // s ≈ 0.17 → skipped
    const vivid = pixels(20, [220, 20, 40])
    expect(dominantColor([...dull, ...muted, ...vivid])).toBe('#dc1428')
    const lessDull = pixels(40, [150, 110, 90]) // s = 0.25, weight 40 × 0.25 = 10
    const red = pixels(15, [220, 20, 40]) // s ≈ 0.83, weight 15 × 0.83 ≈ 12.5
    expect(dominantColor([...lessDull, ...red])).toBe('#dc1428')
  })
})

describe('mixHex', () => {
  it('0 / 1 / halfway', () => {
    expect(mixHex('#000000', '#ffffff', 0)).toBe('#000000')
    expect(mixHex('#000000', '#ffffff', 1)).toBe('#ffffff')
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080')
  })
})

describe('tintBackground', () => {
  it('starts at the full tint when the text stays readable', () => {
    const tint = tintBackground('#0a0a0a', '#1e3cc8', '#ffffff')
    expect(tint?.background).toBe(mixHex('#0a0a0a', '#1e3cc8', TINT_START))
  })

  it('null when no tint keeps the text readable', () => {
    expect(tintBackground('#777777', '#ff0000', '#888888')).toBeNull()
    expect(tintBackground('not a color', '#ff0000', '#ffffff')).toBeNull()
  })

  // Every built-in theme × 36 hues × 3 lightness levels (near-black, mid, near-white)
  it.each(THEME_NAMES)('%s: every tint keeps hero text ≥ 4.5:1', (name) => {
    const theme = THEMES[name]
    const text = heroTextBase(theme)
    for (let hue = 0; hue < 360; hue += 10) {
      for (const l of [0.05, 0.5, 0.95]) {
        const color = hslToHex([hue, 0.8, l])
        const tint = tintBackground(theme.contentBg, color, text)
        if (!tint) continue
        for (const alpha of HERO_TEXT_ALPHAS) {
          expect(
            textContrast(tint.background, text, alpha),
            `${name} ${color} α${alpha}`
          ).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })

  it('an extra text color (the link) also stays ≥ 4.5:1, or there is no tint', () => {
    // Indigo link on a dark base: a similar blue poster would pull the background toward it
    const link = '#6f73ff'
    for (let hue = 200; hue < 280; hue += 5) {
      const color = hslToHex([hue, 0.8, 0.55])
      const tint = tintBackground('#141414', color, '#ffffff', [link])
      if (tint)
        expect(
          contrastRgb(parseHex(link) as Rgb, parseHex(tint.background) as Rgb),
          color
        ).toBeGreaterThanOrEqual(4.5)
    }
    // A link that's unreadable even on the plain background → never a tint
    expect(tintBackground('#141414', '#1e3cc8', '#ffffff', ['#202020'])).toBeNull()
    expect(tintBackground('#141414', '#1e3cc8', '#ffffff', ['nope'])).toBeNull()
  })

  // The real case: each theme's rendered colorLink (what "Show more" uses)
  it.each(THEME_NAMES)('%s: every tint keeps the rendered colorLink ≥ 4.5:1', (name) => {
    const theme = THEMES[name]
    const { colorLink } = antTheme.getDesignToken(antdThemeConfig(theme, false))
    expect(parseHex(colorLink), `${name} colorLink ${colorLink} is hex`).not.toBeNull()
    for (let hue = 0; hue < 360; hue += 10) {
      for (const l of [0.05, 0.5, 0.95]) {
        const tint = tintBackground(theme.contentBg, hslToHex([hue, 0.8, l]), heroTextBase(theme), [
          colorLink,
        ])
        if (!tint) continue
        expect(
          contrastRgb(parseHex(colorLink) as Rgb, parseHex(tint.background) as Rgb)
        ).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('Default Light with a nearly black poster stays readable', () => {
    const theme = THEMES['Default Light']
    const tint = tintBackground(theme.contentBg, '#0a0a12', heroTextBase(theme))
    if (tint)
      expect(textContrast(tint.background, heroTextBase(theme), 0.65)).toBeGreaterThanOrEqual(4.5)
  })
})
