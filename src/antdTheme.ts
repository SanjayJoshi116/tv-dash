import { theme as antTheme, type ThemeConfig } from 'antd'
import type { Theme } from './types/theme'
import {
  AA_TEXT_CONTRAST,
  contrastRatio,
  mixColors,
  readableTextOn,
  withContrast,
} from './utils/color'
import { statusAvoidColors, statusColor, statusFloor } from './constants/colors'
import { heroTextBase } from './utils/posterColor'

// antd ConfigProvider theme for a dashboard Theme. Pure, so the theme contract test checks what
// antd actually renders.
// - algorithm from isDark (the dark algorithm shifts colorPrimary: Default Dark's #6366f1 renders
//   as #575ad0, so contrast must be judged on antd's derived token, not the seed)
// - text on the primary fill (onPrimary): white when it reaches 4.5:1 on the rendered primary,
//   else black — white fails on Dracula / High Contrast / Nord / Solarized Light and on pale
//   Custom accents. Set only on the components that draw text on the primary (primary Button,
//   Badge counts filled with the primary, Switch labels, the dark Menu's selected item): the
//   global colorTextLightSolid stays antd's white, which Tooltips (colorBgSpotlight), Spin,
//   Avatar and the dark Menu's group titles also use
// - colorLink (every <a> and type="link" Button — antd's fixed blue otherwise, ≈ 3.5:1 on dark
//   surfaces): the rendered primary, lightness-shifted until ≥ 4.5:1 on the page (contentBg) and
//   on the card / table surface (rendered colorBgContainer)
// - dark Menu (the sidebar on dark themes) item text: the theme's text, ≥ 4.5:1 on headerBg (the
//   Sider background), instead of antd's white at 65 % alpha idle
// - motion off under reduced motion (Tabs ink bar, Select dropdown, Spin…)
export function antdThemeConfig(theme: Theme, reducedMotion: boolean): ThemeConfig {
  const algorithm = theme.isDark ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm
  const { onPrimary, colorLink } = derivedColors(theme, algorithm)
  return {
    algorithm,
    token: { ...theme.token, motion: !reducedMotion, colorLink },
    components: {
      Button: { primaryColor: onPrimary },
      Badge: { colorTextLightSolid: onPrimary },
      Switch: { colorTextLightSolid: onPrimary },
      ...(theme.isDark && {
        Menu: { ...darkMenuColors(theme), darkItemSelectedColor: onPrimary },
      }),
    },
  }
}

// Dark Menu item text on the Sider (headerBg): idle a little dimmer than hover, both ≥ 4.5:1.
// Cheap (no token derivation), so not in the derived-colors cache
function darkMenuColors(theme: Theme) {
  const text = withContrast(heroTextBase(theme), [theme.headerBg], AA_TEXT_CONTRAST)
  const idle = mixColors(text, theme.headerBg, 0.3) ?? text
  return {
    darkItemColor: withContrast(idle, [theme.headerBg], AA_TEXT_CONTRAST),
    darkItemHoverColor: text,
  }
}

// The two surfaces colors are drawn on: the page (contentBg) and cards / tables (the
// colorBgContainer antd renders for this theme). Same per-theme cache as the antd config
export function surfaceBackgrounds(theme: Theme): readonly [string, string] {
  const algorithm = theme.isDark ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm
  return derivedColors(theme, algorithm).surfaces
}

// A status color for this theme's surfaces and floor (constants/colors.ts statusColor) — what
// components draw on the page / a card. Cached per Theme object (built-ins are constants, Custom
// is memoized per accent), so a call is a Map lookup
const statusColorCache = new WeakMap<Theme, Map<string, string>>()
export function themeStatusColor(theme: Theme, status: string, fallback: string): string {
  let colors = statusColorCache.get(theme)
  if (!colors) statusColorCache.set(theme, (colors = new Map()))
  const key = `${status}|${fallback}`
  let color = colors.get(key)
  if (color === undefined) {
    color = statusColor(
      status,
      surfaceBackgrounds(theme),
      statusFloor(theme),
      fallback,
      statusAvoidColors(theme)
    )
    colors.set(key, color)
  }
  return color
}

// Each getDesignToken is a full token derivation (several ms) and the colorLink search may take a
// few, so results are cached per theme colors — a theme revisit or a reduced-motion toggle is free.
// Bounded: a Custom accent drag yields a new key per value.
const CACHE_MAX = 32
const cache = new Map<
  string,
  { onPrimary: string; colorLink: string; surfaces: readonly [string, string] }
>()

function derivedColors(theme: Theme, algorithm: NonNullable<ThemeConfig['algorithm']>) {
  const key = `${theme.isDark}|${theme.contentBg}|${JSON.stringify(theme.token)}`
  const hit = cache.get(key)
  if (hit) return hit
  const token = theme.token
  const rendered = antTheme.getDesignToken({ algorithm, token })
  const bgs = [theme.contentBg, rendered.colorBgContainer] as const
  // The dark algorithm shifts the colorLink seed too (toward the background), so the seed aims
  // higher until what antd renders reaches 4.5:1: the lowest such seed target, by bisection (a
  // few derivations on a cache miss — a Custom accent drag misses on every value)
  const seedFor = (target: number) => withContrast(rendered.colorPrimary, bgs, target)
  const passes = (seed: string) => {
    const out = antTheme.getDesignToken({
      algorithm,
      token: { ...token, colorLink: seed },
    }).colorLink
    return bgs.every((bg) => contrastRatio(out, bg) >= AA_TEXT_CONTRAST)
  }
  let colorLink = seedFor(AA_TEXT_CONTRAST)
  if (!passes(colorLink)) {
    let lo = AA_TEXT_CONTRAST // fails
    let hi = 21 // the most a seed can aim for
    while (hi - lo > 0.1) {
      const mid = (lo + hi) / 2
      if (passes(seedFor(mid))) hi = mid
      else lo = mid
    }
    colorLink = seedFor(hi)
  }
  const result = {
    onPrimary: readableTextOn(rendered.colorPrimary),
    colorLink,
    surfaces: bgs,
  }
  const oldest = cache.keys().next().value
  if (cache.size >= CACHE_MAX && oldest !== undefined) cache.delete(oldest)
  cache.set(key, result)
  return result
}
