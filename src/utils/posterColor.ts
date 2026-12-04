import type { Theme } from '../types/theme'
import { AA_TEXT_CONTRAST, contrastRgb, parseHex, rgbToHex, rgbToHsl, type Rgb } from './color'
import { tmdbSized } from './posterUrl'

// Show Detail's poster tint: pure color logic (the hook that reads pixels is usePosterColor).

// The ~5 KB `w92` rendition of a TMDB poster (enough for one color); any other URL unchanged
export const smallPosterUrl = (url: string): string => tmdbSized(url, 'w92')

// Pixels skipped: mostly transparent, near-black / near-white, or greyish
const MIN_ALPHA = 128
const MIN_SATURATION = 0.2

// The poster's dominant color from RGBA bytes: 4-bit-per-channel buckets, each pixel weighted by
// its saturation (a small vivid area beats a large dull one), the winning bucket's average.
// Greyscale / transparent / blank → null (no tint).
export function dominantColor(rgba: ArrayLike<number>): string | null {
  const buckets = new Map<number, { weight: number; r: number; g: number; b: number; n: number }>()
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    // In range by the loop bound; `?? 0` only satisfies the index type (no allocation per pixel)
    const r = rgba[i] ?? 0,
      g = rgba[i + 1] ?? 0,
      b = rgba[i + 2] ?? 0,
      a = rgba[i + 3] ?? 0
    if (a < MIN_ALPHA) continue
    const max = Math.max(r, g, b),
      min = Math.min(r, g, b)
    if (max < 24 || min > 232) continue
    const [, s] = rgbToHsl([r, g, b])
    if (s < MIN_SATURATION) continue
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
    const bucket = buckets.get(key) ?? { weight: 0, r: 0, g: 0, b: 0, n: 0 }
    bucket.weight += s
    bucket.r += r
    bucket.g += g
    bucket.b += b
    bucket.n++
    buckets.set(key, bucket)
  }
  let best: { weight: number; r: number; g: number; b: number; n: number } | null = null
  for (const bk of buckets.values()) if (!best || bk.weight > best.weight) best = bk
  if (!best) return null
  const { r, g, b, n } = best
  return rgbToHex([r / n, g / n, b / n])
}

const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]

// `t` of the way from a to b (0 = a, 1 = b), as hex
export function mixHex(a: string, b: string, t: number): string {
  const x = parseHex(a),
    y = parseHex(b)
  if (!x || !y) return a
  return rgbToHex(mixRgb(x, y, t))
}

// The text the hero shows: antd's base text color at its primary / secondary alphas
export const HERO_TEXT_ALPHAS = [0.88, 0.65] as const

export const heroTextBase = (theme: Pick<Theme, 'isDark' | 'token'>): string =>
  theme.token.colorTextBase ?? (theme.isDark ? '#ffffff' : '#000000')

export const TINT_START = 0.18
export const TINT_STEP = 0.03
export const TINT_BORDER = 0.35

export interface Tint {
  background: string
  border: string
}

// The hero's tinted background: contentBg moved TINT_START toward the poster color, stepped down
// by TINT_STEP until the hero text (textBase at each HERO_TEXT_ALPHAS, composited over the tint)
// is ≥ 4.5:1 everywhere, and so is every opaque `extraText` color (the rendered colorLink —
// "Show more" — which the theme contract only guarantees on contentBg / colorBgContainer); null
// when no step works (or a color can't be parsed). The border (TINT_BORDER) is decorative, so it
// has no contrast floor.
export function tintBackground(
  contentBg: string,
  color: string,
  textBase: string,
  extraText: readonly string[] = []
): Tint | null {
  const bg = parseHex(contentBg),
    c = parseHex(color),
    text = parseHex(textBase)
  const extra = extraText.map(parseHex)
  if (!bg || !c || !text || extra.some((x) => !x)) return null
  for (let step = Math.round(TINT_START / TINT_STEP); step >= 1; step--) {
    const tinted = mixRgb(bg, c, step * TINT_STEP)
    // Rounded first: what gets rendered is the hex
    const rendered = parseHex(rgbToHex(tinted)) as Rgb
    const readable =
      HERO_TEXT_ALPHAS.every(
        (alpha) => contrastRgb(mixRgb(rendered, text, alpha), rendered) >= AA_TEXT_CONTRAST
      ) && extra.every((x) => contrastRgb(x as Rgb, rendered) >= AA_TEXT_CONTRAST)
    if (readable)
      return { background: rgbToHex(rendered), border: rgbToHex(mixRgb(bg, c, TINT_BORDER)) }
  }
  return null
}
