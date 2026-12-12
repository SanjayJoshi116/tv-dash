// WCAG 2.x contrast ratio for tests — the theme contract (themes.test.ts, hex) and the e2e badge
// check (computed `rgb()` strings) share one formula: utils/color.ts. Accepts #rgb / #rrggbb /
// rgb() / rgba().
import { contrastRgb, mixColors, parseHex, rgbToHex, type Rgb } from './color'

// A CSS color (#hex / rgb() / rgba()) → its RGB channels (alpha ignored)
export function channels(color: string): Rgb {
  const hex = color.startsWith('#') ? parseHex(color) : null
  if (hex) return hex
  return (color.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number) as unknown as Rgb
}

// A CSS color as drawn over the opaque `bg` (hex): an rgba() alpha composited, else the color itself
export function composite(color: string, bg: string): string {
  const alpha = /^rgba\(.*,\s*([\d.]+)\)$/.exec(color)?.[1]
  const solid = rgbToHex(channels(color))
  return alpha === undefined ? solid : (mixColors(bg, solid, Number(alpha)) ?? solid)
}

export function contrast(a: string, b: string): number {
  return contrastRgb(channels(a), channels(b))
}
