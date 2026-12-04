import { theme as antTheme, type ThemeConfig } from 'antd'
import type { Theme } from './types/theme'
import { AA_TEXT_CONTRAST, contrastRatio, readableTextOn, withContrast } from './utils/color'

// antd ConfigProvider theme for a dashboard Theme. Pure, so the theme contract test checks what
// antd actually renders.
// - algorithm from isDark (the dark algorithm shifts colorPrimary: Default Dark's #6366f1 renders
//   as #575ad0, so contrast must be judged on antd's derived token, not the seed)
// - colorTextLightSolid (primary-button text, antd's fixed #fff otherwise): white when it reaches
//   4.5:1 on the rendered primary, else black — white fails on Dracula / High Contrast / Nord /
//   Solarized Light and on pale Custom accents
// - colorLink (every <a> and type="link" Button — antd's fixed blue otherwise, ≈ 3.5:1 on dark
//   surfaces): the rendered primary, lightness-shifted until ≥ 4.5:1 on the page (contentBg) and
//   on the card / table surface (rendered colorBgContainer)
// - motion off under reduced motion (Tabs ink bar, Select dropdown, Spin…)
export function antdThemeConfig(theme: Theme, reducedMotion: boolean): ThemeConfig {
  const algorithm = theme.isDark ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm
  const { colorTextLightSolid, colorLink } = derivedColors(theme, algorithm)
  return {
    algorithm,
    token: { ...theme.token, motion: !reducedMotion, colorTextLightSolid, colorLink },
  }
}

// Each getDesignToken is a full token derivation (several ms) and the colorLink search may take a
// few, so results are cached per theme colors — a theme revisit or a reduced-motion toggle is free.
// Bounded: a Custom accent drag yields a new key per value.
const CACHE_MAX = 32
const cache = new Map<string, { colorTextLightSolid: string; colorLink: string }>()

function derivedColors(theme: Theme, algorithm: NonNullable<ThemeConfig['algorithm']>) {
  const key = `${theme.isDark}|${theme.contentBg}|${JSON.stringify(theme.token)}`
  const hit = cache.get(key)
  if (hit) return hit
  const token = theme.token
  const rendered = antTheme.getDesignToken({ algorithm, token })
  const bgs = [theme.contentBg, rendered.colorBgContainer]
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
  const result = { colorTextLightSolid: readableTextOn(rendered.colorPrimary), colorLink }
  const oldest = cache.keys().next().value
  if (cache.size >= CACHE_MAX && oldest !== undefined) cache.delete(oldest)
  cache.set(key, result)
  return result
}
