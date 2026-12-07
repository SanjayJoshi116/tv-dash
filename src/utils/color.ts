// Pure color math (no deps): hex ↔ RGB ↔ HSL and WCAG 2.x contrast. Used by the Custom theme's
// palette builder (customTheme.ts) and, via contrast.fixture.ts, by the theme contract tests.

export type Rgb = readonly [r: number, g: number, b: number] // 0–255
export type Hsl = readonly [h: number, s: number, l: number] // h 0–360, s / l 0–1

// '#rgb' / '#rrggbb' (case-insensitive) → RGB; anything else → null
export function parseHex(hex: string): Rgb | null {
  const digits = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex)?.[1]
  if (digits === undefined) return null
  const h = digits.length === 3 ? [...digits].map((c) => c + c).join('') : digits
  const byte = (i: number) => parseInt(h.slice(i, i + 2), 16)
  return [byte(0), byte(2), byte(4)]
}

// A palette entry by any index (wraps around). The palette is non-empty — the theme contract test
// pins chartColors at 10 — so this never reads past the end
export function paletteAt(colors: readonly [string, ...string[]], i: number): string {
  return colors[((i % colors.length) + colors.length) % colors.length] ?? colors[0]
}

// A translucent version of a hex color for tints (`#ccc` and `#cccccc` alike) — `rgba(r, g, b, a)`.
// Anything unparseable comes back unchanged (no tint, never a broken CSS value like `#ccc40`).
export function withAlpha(color: string, alpha: number): string {
  const rgb = parseHex(color)
  return rgb ? `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})` : color
}

// `a` blended toward `b` by `t` (0 → a, 1 → b, clamped), per RGB channel — an opaque color, so a
// contrast against it is testable (unlike an alpha tint over an unknown parent). Invalid hex → null
export function mixColors(a: string, b: string, t: number): string | null {
  const ra = parseHex(a)
  const rb = parseHex(b)
  if (!ra || !rb) return null
  const k = Math.min(1, Math.max(0, t))
  return rgbToHex([
    ra[0] + (rb[0] - ra[0]) * k,
    ra[1] + (rb[1] - ra[1]) * k,
    ra[2] + (rb[2] - ra[2]) * k,
  ])
}

export function rgbToHex([r, g, b]: Rgb): string {
  return (
    '#' +
    [r, g, b]
      .map((v) =>
        Math.round(Math.min(255, Math.max(0, v)))
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  )
}

export function rgbToHsl([r, g, b]: Rgb): Hsl {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255]
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  let h: number
  if (max === rn) h = ((gn - bn) / d) % 6
  else if (max === gn) h = (bn - rn) / d + 2
  else h = (rn - gn) / d + 4
  return [(h * 60 + 360) % 360, s, l]
}

export function hslToRgb([h, s, l]: Hsl): Rgb {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const hp = (((h % 360) + 360) % 360) / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  const [r1, g1, b1] =
    hp < 1
      ? [c, x, 0]
      : hp < 2
        ? [x, c, 0]
        : hp < 3
          ? [0, c, x]
          : hp < 4
            ? [0, x, c]
            : hp < 5
              ? [x, 0, c]
              : [c, 0, x]
  const m = l - c / 2
  return [(r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255]
}

// Hex helpers on top of the RGB ones; invalid hex → null
export function hexToHsl(hex: string): Hsl | null {
  const rgb = parseHex(hex)
  return rgb && rgbToHsl(rgb)
}
export const hslToHex = (hsl: Hsl): string => rgbToHex(hslToRgb(hsl))

// WCAG 2.x relative luminance (0 = black, 1 = white)
export function relativeLuminance([r, g, b]: Rgb): number {
  const lin = (v: number) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

export function contrastRgb(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

// Contrast of two hex colors; throws on invalid input (callers pass validated / theme colors)
export function contrastRatio(a: string, b: string): number {
  const ra = parseHex(a)
  const rb = parseHex(b)
  if (!ra || !rb) throw new Error(`contrastRatio: not a hex color: ${ra ? b : a}`)
  return contrastRgb(ra, rb)
}

export type Lab = readonly [l: number, a: number, b: number]

// sRGB hex → CIE L*a*b* (D65); throws on invalid input like contrastRatio
export function hexToLab(hex: string): Lab {
  const rgb = parseHex(hex)
  if (!rgb) throw new Error(`hexToLab: not a hex color: ${hex}`)
  const lin = (v: number) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const [r, g, b] = [lin(rgb[0]), lin(rgb[1]), lin(rgb[2])]
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116)
  const fx = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047)
  const fy = f(0.2126 * r + 0.7152 * g + 0.0722 * b)
  const fz = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883)
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}

// CIE76 color difference (Lab distance): ~2 just noticeable, ≥ 15 clearly different colors at tag size
export function deltaE(a: string, b: string): number {
  const [l1, a1, b1] = hexToLab(a)
  const [l2, a2, b2] = hexToLab(b)
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2)
}

export const AA_TEXT_CONTRAST = 4.5

// `color` with its lightness moved away from the backgrounds (lighter on dark, darker on light) in
// 1% steps until it reaches `min` contrast on every one of them — checked on the rounded hex. The
// backgrounds must share one polarity (page + card surface); the first decides the direction. L 0 /
// 1 always ends the loop. Non-hex input is returned unchanged. `accept`: a further condition on the
// result (e.g. a distance to other colors) — the shift goes on until it holds too.
export function withContrast(
  color: string,
  backgrounds: readonly string[],
  min: number,
  accept: (hex: string) => boolean = () => true
): string {
  const rgb = parseHex(color)
  const first = backgrounds[0]
  const bgRgbs = backgrounds.map(parseHex).filter((b): b is Rgb => b != null)
  if (!rgb || first === undefined || bgRgbs.length !== backgrounds.length) return color
  const lighten = readableTextOn(first) === '#ffffff'
  const [h, s, l] = rgbToHsl(rgb)
  for (let light = l; ; light = lighten ? Math.min(1, light + 0.01) : Math.max(0, light - 0.01)) {
    const hex = light === l ? rgbToHex(rgb) : hslToHex([h, s, light])
    // rgbToHex always yields a parseable hex; a null here would only end the loop early
    const c = parseHex(hex)
    if (!c || light <= 0 || light >= 1) return hex
    if (bgRgbs.every((b) => contrastRgb(c, b) >= min) && accept(hex)) return hex
  }
}

// White or black, whichever has the higher minimum contrast over every background (a gradient's
// stops); with that minimum. Non-hex input → white at 0
const WHITE: Rgb = [255, 255, 255]
const BLACK: Rgb = [0, 0, 0]
export function readableTextOnAll(backgrounds: readonly string[]): {
  text: '#ffffff' | '#000000'
  contrast: number
} {
  const rgbs = backgrounds.map(parseHex)
  if (!rgbs.length || rgbs.some((c) => c == null)) return { text: '#ffffff', contrast: 0 }
  const min = (t: Rgb) => Math.min(...rgbs.map((c) => (c ? contrastRgb(t, c) : 0)))
  const white = min(WHITE)
  const black = min(BLACK)
  return white >= black
    ? { text: '#ffffff', contrast: white }
    : { text: '#000000', contrast: black }
}

// A gradient from `tint` mixed into `bg` (share `maxShare`) to `bg`, with the share backed off in 5%
// steps until white or black text reaches `min` contrast on both stops; none does (or non-hex
// input) → the plain `bg`. Opaque stops, so the contrast is exact (unlike an alpha tint)
export function tintWithContrast(
  bg: string,
  tint: string,
  maxShare: number,
  min: number
): { from: string; to: string; text: '#ffffff' | '#000000' } {
  for (let step = Math.round(maxShare * 20); step > 0; step--) {
    const from = mixColors(bg, tint, step / 20)
    if (from == null) break
    const { text, contrast } = readableTextOnAll([from, bg])
    if (contrast >= min) return { from, to: bg, text }
  }
  return { from: bg, to: bg, text: readableTextOn(bg) }
}

// Text color for a solid background: white when it reaches AA (4.5:1), else black — one of the
// two always does (they cross at ≈ 4.58:1). Non-hex input → white (antd's own default).
export function readableTextOn(bg: string): '#ffffff' | '#000000' {
  const rgb = parseHex(bg)
  if (!rgb) return '#ffffff'
  return contrastRgb([255, 255, 255], rgb) >= AA_TEXT_CONTRAST ? '#ffffff' : '#000000'
}
