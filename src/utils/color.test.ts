import { describe, it, expect } from 'vitest'
import {
  contrastRatio,
  paletteAt,
  deltaE,
  hexToHsl,
  hexToLab,
  mixColors,
  withAlpha,
  hslToHex,
  parseHex,
  readableTextOn,
  rgbToHex,
  rgbToHsl,
  relativeLuminance,
  withContrast,
} from './color'
import { contrast } from './contrast.fixture'

describe('parseHex / rgbToHex', () => {
  it('parses #rrggbb and #rgb, case-insensitive', () => {
    expect(parseHex('#e11d48')).toEqual([225, 29, 72])
    expect(parseHex('#FFF')).toEqual([255, 255, 255])
  })

  it.each(['', 'e11d48', '#e11d4', '#e11d488', '#gggggg', 'red', 'constructor'])(
    'rejects %j',
    (s) => {
      expect(parseHex(s)).toBeNull()
    }
  )

  it('formats lowercase, clamped, rounded', () => {
    expect(rgbToHex([255, 0, 127.6])).toBe('#ff0080')
    expect(rgbToHex([300, -5, 0])).toBe('#ff0000')
  })
})

describe('HSL round trips', () => {
  it.each(['#000000', '#ffffff', '#808080', '#e11d48', '#6366f1', '#fef08a', '#10b981', '#bd93f9'])(
    '%s',
    (hex) => {
      expect(hslToHex(hexToHsl(hex)!)).toBe(hex)
    }
  )

  it('known values', () => {
    expect(rgbToHsl([255, 0, 0])).toEqual([0, 1, 0.5])
    const [h, s, l] = hexToHsl('#808080')!
    expect([h, s]).toEqual([0, 0])
    expect(l).toBeCloseTo(0.502, 3)
    expect(hexToHsl('nope')).toBeNull()
  })

  it('wraps hue', () => {
    expect(hslToHex([360 + 120, 1, 0.5])).toBe('#00ff00')
    expect(hslToHex([-120, 1, 0.5])).toBe('#0000ff')
  })
})

describe('WCAG contrast', () => {
  it('black / white = 21:1, same color = 1:1', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#ffffff', '#000')).toBeCloseTo(21, 5)
    expect(contrastRatio('#6366f1', '#6366f1')).toBe(1)
  })

  it('#777 on white ≈ 4.48', () => {
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
  })

  it('luminance endpoints', () => {
    expect(relativeLuminance([0, 0, 0])).toBe(0)
    expect(relativeLuminance([255, 255, 255])).toBeCloseTo(1, 10)
  })

  it('throws on non-hex input', () => {
    expect(() => contrastRatio('red', '#fff')).toThrow(/not a hex color: red/)
  })

  it('the test fixture agrees for hex and rgb() strings', () => {
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(contrastRatio('#777777', '#ffffff'), 10)
    expect(contrast('rgb(119, 119, 119)', 'rgba(255, 255, 255, 1)')).toBeCloseTo(4.48, 2)
  })
})

describe('withContrast', () => {
  it('returns the color unchanged when it already passes', () => {
    expect(withContrast('#000000', ['#ffffff'], 4.5)).toBe('#000000')
  })
  it('lightens on dark backgrounds until every one passes', () => {
    const out = withContrast('#1668dc', ['#000000', '#141414'], 4.5)
    expect(contrastRatio(out, '#000000')).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(out, '#141414')).toBeGreaterThanOrEqual(4.5)
    expect(hexToHsl(out)![2]).toBeGreaterThan(hexToHsl('#1668dc')![2])
  })
  it('darkens on light backgrounds', () => {
    const out = withContrast('#ffff00', ['#ffffff'], 4.5)
    expect(contrastRatio(out, '#ffffff')).toBeGreaterThanOrEqual(4.5)
    expect(hexToHsl(out)![0]).toBeCloseTo(60, 0)
  })
  it('passes invalid input through', () => {
    expect(withContrast('red', ['#000000'], 4.5)).toBe('red')
    expect(withContrast('#ff0000', ['nope'], 4.5)).toBe('#ff0000')
  })
})

describe('readableTextOn', () => {
  it('keeps white when it reaches 4.5:1, else black', () => {
    expect(readableTextOn('#4f46e5')).toBe('#ffffff')
    expect(readableTextOn('#575ad0')).toBe('#ffffff')
    expect(readableTextOn('#ffd60a')).toBe('#000000')
    expect(readableTextOn('#a480d7')).toBe('#000000')
  })

  it('the chosen color always reaches 4.5:1 (every grey level)', () => {
    for (let v = 0; v <= 255; v++) {
      const bg = rgbToHex([v, v, v])
      expect(contrastRatio(readableTextOn(bg), bg), bg).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('non-hex input → white', () => {
    expect(readableTextOn('rgb(0,0,0)')).toBe('#ffffff')
  })
})

describe('withAlpha', () => {
  it('3- and 6-digit hex → the same rgba', () => {
    expect(withAlpha('#ccc', 0.25)).toBe('rgba(204, 204, 204, 0.25)')
    expect(withAlpha('#cccccc', 0.25)).toBe('rgba(204, 204, 204, 0.25)')
    expect(withAlpha('#6366F1', 0.13)).toBe('rgba(99, 102, 241, 0.13)')
  })

  it('unparseable input comes back unchanged', () => {
    for (const bad of ['red', 'rgb(1, 2, 3)', '#12', '', 'constructor'])
      expect(withAlpha(bad, 0.5)).toBe(bad)
  })
})

describe('hexToLab / deltaE (CIE76)', () => {
  it('maps black and white to L 0 / 100 with neutral a, b', () => {
    const [l0, a0, b0] = hexToLab('#000000')
    const [l1, a1, b1] = hexToLab('#ffffff')
    expect(l0).toBeCloseTo(0, 5)
    expect(l1).toBeCloseTo(100, 1)
    for (const v of [a0, b0, a1, b1]) expect(Math.abs(v)).toBeLessThan(0.05)
  })

  it('matches a reference value (sRGB red ≈ L 53.24, a 80.09, b 67.20)', () => {
    const [l, a, b] = hexToLab('#ff0000')
    expect(l).toBeCloseTo(53.24, 1)
    expect(a).toBeCloseTo(80.09, 0)
    expect(b).toBeCloseTo(67.2, 0)
  })

  it('identical → 0, black / white → 100, symmetric', () => {
    expect(deltaE('#52c41a', '#52C41A')).toBe(0)
    expect(deltaE('#000000', '#ffffff')).toBeCloseTo(100, 1)
    expect(deltaE('#1677ff', '#722ed1')).toBeCloseTo(deltaE('#722ed1', '#1677ff'), 10)
  })

  it('throws on a non-hex color', () => {
    expect(() => deltaE('red', '#000000')).toThrow(/not a hex color/)
  })
})

describe('paletteAt', () => {
  const palette = ['#000001', '#000002', '#000003'] as const

  it('indexes in range and wraps past the end (and below 0)', () => {
    expect([0, 1, 2, 3, 7].map((i) => paletteAt(palette, i))).toEqual([
      '#000001',
      '#000002',
      '#000003',
      '#000001',
      '#000002',
    ])
    expect(paletteAt(palette, -1)).toBe('#000003')
  })
})

describe('mixColors', () => {
  it('returns the endpoints at 0 and 1 (clamped beyond)', () => {
    expect(mixColors('#ff0000', '#0000ff', 0)).toBe('#ff0000')
    expect(mixColors('#ff0000', '#0000ff', 1)).toBe('#0000ff')
    expect(mixColors('#ff0000', '#0000ff', -1)).toBe('#ff0000')
    expect(mixColors('#ff0000', '#0000ff', 2)).toBe('#0000ff')
  })

  it('blends per channel at the midpoint (short hex too)', () => {
    expect(mixColors('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(mixColors('#f00', '#00f', 0.5)).toBe('#800080')
  })

  it('invalid hex → null', () => {
    expect(mixColors('red', '#000000', 0.5)).toBeNull()
    expect(mixColors('#000000', '#12345', 0.5)).toBeNull()
  })
})
