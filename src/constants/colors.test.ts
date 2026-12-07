import { describe, it, expect } from 'vitest'
import {
  COMMON_GENRES,
  FIXED_RATING_SCALE,
  POSTER_TEXT_CONTRAST,
  STATUSES,
  statusFloor,
  completionColor,
  posterPlaceholderColors,
  genreTagColor,
  isUnairedStatus,
  ratingColor,
  ratingTierColors,
  sortStatuses,
  statusDescription,
  statusHex,
  statusLabel,
  statusShort,
  statusTagColor,
  tier,
} from './colors'
import { AA_TEXT_CONTRAST, contrastRatio, deltaE, hexToHsl, readableTextOn } from '../utils/color'
import { surfaceBackgrounds, themeStatusColor } from '../antdTheme'
import { buildCustomTheme } from '../customTheme'
import type { Theme } from '../types/theme'
import { presetPrimaryColors } from '@ant-design/colors'
import { THEMES } from '../themes'
import { THEME_NAMES } from '../types/theme'
import { KNOWN_GENRES } from '../types/series'

describe('tier / ratingTierColors / ratingColor / completionColor', () => {
  it('tier maps thresholds to success / warning / danger', () => {
    expect([tier(8, 8, 6), tier(7.99, 8, 6), tier(6, 8, 6), tier(5.9, 8, 6)]).toEqual([
      'success',
      'warning',
      'warning',
      'danger',
    ])
    expect([tier(75, 75, 40), tier(74, 75, 40), tier(40, 75, 40), tier(39, 75, 40)]).toEqual([
      'success',
      'warning',
      'warning',
      'danger',
    ])
  })

  it.each(THEME_NAMES)('reads colors from the given theme (%s)', (name) => {
    const t = THEMES[name].tiers
    const theme = THEMES[name]
    expect([ratingColor(8, theme), ratingColor(6, theme), ratingColor(5.9, theme)]).toEqual([
      t.success.fill,
      t.warning.fill,
      t.danger.fill,
    ])
    expect([
      ratingTierColors(8, theme),
      ratingTierColors(6, theme),
      ratingTierColors(5.9, theme),
    ]).toEqual([t.success, t.warning, t.danger])
    expect([
      completionColor(75, theme),
      completionColor(40, theme),
      completionColor(39, theme),
    ]).toEqual([t.success.fill, t.warning.fill, t.danger.fill])
  })

  it('same tier, different theme → different color', () => {
    expect(ratingColor(8.4, THEMES['Default Light'])).not.toBe(ratingColor(8.4, THEMES['Dracula']))
  })

  it('unknown (null) rating → undefined', () => {
    expect(ratingColor(null, THEMES['Default Dark'])).toBeUndefined()
    expect(ratingTierColors(null, THEMES['Default Dark'])).toBeUndefined()
  })

  it('a scale moves the rating cutoffs; the default is the fixed 8 / 6', () => {
    const theme = THEMES['Default Dark']
    const t = theme.tiers
    const scale = { high: 8.3, mid: 6.9 }
    expect([
      ratingColor(8.4, theme, scale),
      ratingColor(8.1, theme, scale),
      ratingColor(6.9, theme, scale),
      ratingColor(6.8, theme, scale),
    ]).toEqual([t.success.fill, t.warning.fill, t.warning.fill, t.danger.fill])
    expect(ratingTierColors(8.1, theme, scale)).toEqual(t.warning)
    expect(ratingTierColors(8.1, theme)).toEqual(ratingTierColors(8.1, theme, FIXED_RATING_SCALE))
    expect(FIXED_RATING_SCALE).toEqual({ high: 8, mid: 6 })
  })
})

describe('status colors', () => {
  it('exposes literal-key hex + tag per status', () => {
    expect(STATUSES['Returning Series']).toMatchObject({ hex: '#52c41a', tag: 'green' })
  })
  it('returns known colors, with Canceled matching its red tag preset', () => {
    expect(statusHex('Canceled', '#000')).toBe('#f5222d')
    expect(statusTagColor('Canceled')).toBe('red')
  })

  it('falls back for unknown statuses', () => {
    expect(statusHex('Hiatus', '#123456')).toBe('#123456')
    expect(statusTagColor('Hiatus')).toBe('default')
    expect(statusLabel('Hiatus')).toBe('Hiatus')
    expect(statusShort('Hiatus')).toBe('Hiatus')
    expect(statusDescription('Hiatus')).toBeUndefined()
  })

  it('only Planned and Pilot are unaired; an unknown status counts as aired', () => {
    const unaired = Object.keys(STATUSES).filter(isUnairedStatus)
    expect(unaired).toEqual(['Planned', 'Pilot'])
    expect(isUnairedStatus('Hiatus')).toBe(false)
    expect(isUnairedStatus('constructor')).toBe(false)
  })

  it('describes every known status in one line', () => {
    expect(statusDescription('Canceled')).toBe('No further seasons planned')
    for (const s of Object.values(STATUSES)) expect(s.description).toMatch(/^[^\n]+$/)
  })

  it('labels known statuses from the table (Returning Series badges as "Airing")', () => {
    expect(statusLabel('Returning Series')).toBe('Returning Series')
    expect(statusShort('Returning Series')).toBe('Airing')
    expect(statusShort('In Production')).toBe('In production')
  })

  it.each(Object.entries(STATUSES))('%s badge text (onHex) is ≥ 4.5:1 on its hex', (_, s) => {
    expect(contrastRatio(s.onHex, s.hex)).toBeGreaterThanOrEqual(4.5)
  })

  it('ignores inherited Object.prototype keys', () => {
    expect(statusHex('constructor', '#123456')).toBe('#123456')
    expect(statusTagColor('toString')).toBe('default')
    expect(statusLabel('constructor')).toBe('constructor')
    expect(statusShort('toString')).toBe('toString')
    expect(statusDescription('constructor')).toBeUndefined()
    expect(genreTagColor('constructor')).toBe('default')
  })
})

describe('sortStatuses', () => {
  it('orders known statuses first, unknown ones alphabetically, deduped', () => {
    expect(sortStatuses(['Zeta', 'Ended', 'Hiatus', 'Returning Series', 'Ended'])).toEqual([
      'Returning Series',
      'Ended',
      'Hiatus',
      'Zeta',
    ])
  })
})

describe('genre colors', () => {
  it.each(KNOWN_GENRES)('colors the TV genre %s', (genre) => {
    expect(genreTagColor(genre)).not.toBe('default')
  })

  it('gives each common genre its own color', () => {
    const colors = COMMON_GENRES.map(genreTagColor)
    expect(new Set(colors).size).toBe(COMMON_GENRES.length)
  })

  it('keeps Action & Adventure off the reddish presets (it often sits next to a Canceled tag)', () => {
    expect(['red', 'volcano', 'magenta']).not.toContain(genreTagColor('Action & Adventure'))
  })

  it('falls back to default for unknown and movie-only genres', () => {
    expect(genreTagColor('Telenovela')).toBe('default')
    expect(genreTagColor('Thriller')).toBe('default')
    expect(genreTagColor('__proto__')).toBe('default')
  })
})

// Palettes that meet on one screen must stay apart (Show Detail: status tag + genre tags + rating
// badge + completion; cards / tables: status + genres + rating). Rules table: docs/Claude_History.md.
describe('palette collisions', () => {
  const MIN_DELTA_E = 15
  // The statuses that actually occur in libraries; In Production / Planned / Pilot are rare and may
  // share a preset with a common genre (Drama blue, Animation purple, Action orange) — the text tells them apart
  const FREQUENT_STATUSES = ['Returning Series', 'Ended', 'Canceled'] as const
  // A genre tag's closest single hex: its antd preset's -6 shade
  const genreHex = (genre: string) => {
    const preset = genreTagColor(genre)
    const hex = (presetPrimaryColors as Record<string, string | undefined>)[preset]
    if (!hex) throw new Error(`no preset hex for ${genre} (${preset})`)
    return hex
  }

  it('no common genre uses a frequent status tag preset', () => {
    const statusTags: string[] = FREQUENT_STATUSES.map((s) => STATUSES[s].tag)
    const clashes = COMMON_GENRES.filter((g) => statusTags.includes(genreTagColor(g)))
    expect(clashes, `common genres on a status preset: ${clashes.join(', ')}`).toEqual([])
  })

  it.each(THEME_NAMES)(
    '%s: status and common-genre colors differ from tier fills and star (ΔE ≥ 15)',
    (name) => {
      const theme = THEMES[name]
      const targets = {
        ...Object.fromEntries(
          Object.entries(theme.tiers).map(([tier, c]) => [`${tier} tier`, c.fill])
        ),
        star: theme.star,
      }
      const sources = [
        ...Object.entries(STATUSES).map(([status, s]) => [`status ${status}`, s.hex] as const),
        ...COMMON_GENRES.map((g) => [`genre ${g}`, genreHex(g)] as const),
      ]
      const close: string[] = []
      for (const [label, hex] of sources) {
        for (const [target, fill] of Object.entries(targets)) {
          const d = deltaE(hex, fill)
          if (d < MIN_DELTA_E)
            close.push(`${label} ${hex} vs ${target} ${fill} (ΔE ${d.toFixed(1)})`)
        }
      }
      expect(close, close.join('; ')).toEqual([])
    }
  )
})

// Poster placeholder initials stay readable on both gradient stops in every built-in theme, for
// every chart color (= every genre tint)
describe('poster placeholder colors', () => {
  it.each(THEME_NAMES)('%s: initials ≥ 3:1 on both stops for every chart color', (name) => {
    const theme = THEMES[name]
    for (const genre of KNOWN_GENRES.slice(0, theme.chartColors.length)) {
      const c = posterPlaceholderColors([genre], theme.chartColors, theme.posterFallbackBg)
      expect(c.to).toBe(theme.posterFallbackBg)
      expect(contrastRatio(c.text, c.from), `${name} ${genre}`).toBeGreaterThanOrEqual(
        POSTER_TEXT_CONTRAST
      )
      expect(contrastRatio(c.text, c.to), `${name} ${genre}`).toBeGreaterThanOrEqual(
        POSTER_TEXT_CONTRAST
      )
    }
  })

  it('tints by the first known genre; no known genre → the plain background', () => {
    const theme = THEMES[THEME_NAMES[0]]
    const bg = theme.posterFallbackBg
    expect(posterPlaceholderColors(['Telenovela', 'Drama'], theme.chartColors, bg)).toEqual(
      posterPlaceholderColors(['Drama'], theme.chartColors, bg)
    )
    expect(posterPlaceholderColors(['Drama'], theme.chartColors, bg).from).not.toBe(bg)
    const plain = posterPlaceholderColors(['Telenovela'], theme.chartColors, bg)
    expect(plain.from).toBe(bg)
    expect(plain.to).toBe(bg)
  })
})

// Status colors drawn on theme surfaces (status chart + legend, Watch Status bars, status icons):
// per theme, built-in and Custom on both bases. Measured shifts: docs/Claude_History.md
describe('status colors per theme', () => {
  const THEMES_UNDER_TEST: [string, Theme][] = [
    ...THEME_NAMES.map((n) => [n, THEMES[n]] as [string, Theme]),
    ['Custom dark', buildCustomTheme('#e11d48', 'dark')],
    ['Custom light', buildCustomTheme('#e11d48', 'light')],
  ]
  const KNOWN = Object.keys(STATUSES) as (keyof typeof STATUSES)[]
  // What components draw (the fallback is unused for a known status)
  const shifted = (theme: Theme, status: string) => themeStatusColor(theme, status, '#000000')

  it("floor: the theme's declared graphicsFloor (High Contrast 4.5), else 3", () => {
    for (const [name, theme] of THEMES_UNDER_TEST)
      expect(statusFloor(theme), name).toBe(name === 'High Contrast' ? 4.5 : 3)
  })

  it.each(THEMES_UNDER_TEST)(
    '%s: every known status ≥ floor on page and card, hue kept, unchanged when it passed',
    (_, theme) => {
      const surfaces = surfaceBackgrounds(theme)
      const floor = statusFloor(theme)
      for (const status of KNOWN) {
        const hex = STATUSES[status].hex
        const color = shifted(theme, status)
        for (const bg of surfaces)
          expect(contrastRatio(color, bg), `${status} ${color} on ${bg}`).toBeGreaterThanOrEqual(
            floor
          )
        if (surfaces.every((bg) => contrastRatio(hex, bg) >= floor)) expect(color).toBe(hex)
        const [h0, s0] = hexToHsl(hex) ?? [0, 0]
        const [h1] = hexToHsl(color) ?? [0, 0]
        if (s0 > 0.05) {
          const dh = Math.min(Math.abs(h1 - h0), 360 - Math.abs(h1 - h0))
          expect(dh, `${status} hue ${h0} → ${h1}`).toBeLessThanOrEqual(5)
        }
        // Text on a status color: readableTextOn
        expect(contrastRatio(readableTextOn(color), color)).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST)
      }
    }
  )

  it.each(THEMES_UNDER_TEST)(
    '%s: shifted statuses stay apart from tier fills, star and each other (ΔE ≥ 15)',
    (_, theme) => {
      const MIN = 15
      const targets: [string, string][] = [
        ...Object.entries(theme.tiers).map(([t, c]) => [`${t} tier`, c.fill] as [string, string]),
        ['star', theme.star],
      ]
      const close: string[] = []
      for (const status of KNOWN) {
        const color = shifted(theme, status)
        for (const [label, fill] of targets) {
          const d = deltaE(color, fill)
          if (d < MIN) close.push(`${status} ${color} vs ${label} ${fill} (ΔE ${d.toFixed(1)})`)
        }
      }
      const frequent = ['Returning Series', 'Ended', 'Canceled'] as const
      for (let i = 0; i < frequent.length; i++)
        for (let j = i + 1; j < frequent.length; j++) {
          const a = frequent[i]!
          const b = frequent[j]!
          const d = deltaE(shifted(theme, a), shifted(theme, b))
          if (d < MIN) close.push(`${a} vs ${b} (ΔE ${d.toFixed(1)})`)
        }
      expect(close, close.join('; ')).toEqual([])
    }
  )

  it('an unknown status takes the fallback (a chart color: already passing, unchanged)', () => {
    const theme = THEMES['Default Dark']
    const fallback = theme.chartColors[0]
    expect(themeStatusColor(theme, 'Weird', fallback)).toBe(fallback)
  })
})
