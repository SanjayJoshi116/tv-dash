// Theme types + the built-in theme names. Import-free (types and two plain constants only):
// themes.ts / settings.ts import it, and vite.config.ts bundles themes.ts for the boot script.
// The theme objects and their functions stay in themes.ts.

// The built-in themes, in picker order. themes.ts' THEME_DEFS `satisfies Record<ThemeName, ThemeDef>`
// (a missing / extra theme fails to compile); the contract test checks the key order
export const THEME_NAMES = [
  'Default Dark',
  'Default Light',
  'Dracula',
  'High Contrast',
  'OLED Black',
  'Nord',
  'Solarized Light',
] as const
export type ThemeName = (typeof THEME_NAMES)[number]

// The user's accent theme (customTheme.ts builds it on a built-in base)
export const CUSTOM_THEME = 'Custom'

export type Tier = 'success' | 'warning' | 'danger'

// Exactly 10 chart colors (the contract test checks them): a fixed index 0–9 is always defined.
// A computed index goes through paletteAt (utils/color.ts)
export type ChartColors = readonly [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
]

// Everything a theme defines; `name` is added from its THEME_DEFS key
export type ThemeDef = {
  isDark: boolean
  token: { colorPrimary: string; colorBgBase: string; colorTextBase?: string }
  headerBg: string
  contentBg: string
  borderColor: string
  posterFallbackBg: string
  chartColors: ChartColors
  chartGrid: string
  chartText: string
  // Good / medium / poor values (ratings, completion): fill ≥ 3:1 vs contentBg, onFill ≥ 4.5:1 vs fill,
  // and every pair of fills ≥ 1.4:1 apart in luminance (tiers readable without color vision / in grayscale)
  tiers: Record<Tier, { fill: string; onFill: string }>
  // Star icon next to ratings in compact lists (same for every rating) — ≥ 3:1 vs contentBg
  star: string
  // Card look (layout.ts cardStyle / cardShadow): corner radius in px + a CSS box-shadow
  card: { radius: number; shadow: string }
  // Contrast floor for non-text graphics on the page / cards (status colors — colors.ts
  // statusFloor). Unset = 3:1; High Contrast declares 4.5, which its chart colors must meet too
  graphicsFloor?: number
}

// `name`: a built-in theme, or 'Custom'
export type Theme = ThemeDef & { name: ThemeName | typeof CUSTOM_THEME }

// What the System option follows: the OS dark preference and `prefers-contrast: more`
export interface SystemPreferences {
  dark: boolean
  moreContrast: boolean
}
