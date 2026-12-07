import { KNOWN_GENRES, KNOWN_STATUSES, type KnownStatus, type TvGenre } from '../types/series'
import { lookup } from '../utils/lookup'
import { deltaE, paletteAt, readableTextOn, tintWithContrast, withContrast } from '../utils/color'
import type { Theme, Tier } from '../types/theme'

// Semantic color tables and tier math: genres, rating / completion tiers, statuses

// Tag color per TMDB TV genre — a genre added to KNOWN_GENRES without a color fails to compile.
// The nine common genres get distinct presets; rare ones share within a family (factual, family,
// rare dramas). No common genre uses the red / green of the two frequent statuses (Canceled /
// Returning Series), and Action & Adventure (the most common next to a Canceled tag) stays clear of
// the reddish presets. With 11 presets and 5 taken by statuses, some common genres still share a
// preset with a rare status (Drama / In Production blue, Animation / Planned purple, Action /
// Pilot orange) — allowed: those statuses are rare (colors.test.ts 'palette collisions' keeps the
// frequent ones disjoint and every color ΔE ≥ 15 from tier fills / star). Unknown genres: 'default'.
const GENRE_COLORS = {
  Drama: 'blue',
  'Sci-Fi & Fantasy': 'geekblue',
  'Action & Adventure': 'orange',
  Animation: 'purple',
  Comedy: 'gold',
  Crime: 'magenta',
  Mystery: 'cyan',
  Documentary: 'lime',
  News: 'lime',
  Reality: 'lime',
  Talk: 'lime',
  Family: 'volcano',
  Kids: 'volcano',
  'War & Politics': 'orange',
  Western: 'orange',
  Soap: 'magenta',
} as const satisfies Record<TvGenre, string>

// The genres most libraries are made of (each its own color) — tests check they stay distinct
export const COMMON_GENRES = [
  'Drama',
  'Sci-Fi & Fantasy',
  'Action & Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Mystery',
  'Documentary',
  'Family',
] as const satisfies readonly TvGenre[]

export function genreTagColor(genre: string): string {
  return lookup<string>(GENRE_COLORS, genre) ?? 'default'
}

// Good / medium / poor by threshold — pure; colors come from the active theme's `tiers`
export const tier = (v: number, high: number, mid: number): Tier =>
  v >= high ? 'success' : v >= mid ? 'warning' : 'danger'

// Rating cutoffs: good ≥ high, medium ≥ mid, poor below. Fixed (the default) or relative to the
// library (relativeRatingScale in utils/derive.ts, picked by useRatingScale())
export type RatingScale = { readonly high: number; readonly mid: number }
export const FIXED_RATING_SCALE: RatingScale = Object.freeze({ high: 8, mid: 6 })

// Setting `ratingTiers`: fixed cutoffs (default) or relative to the library
export type RatingTiers = 'fixed' | 'relative'
export const parseRatingTiers = (raw: unknown): RatingTiers =>
  raw === 'relative' ? 'relative' : 'fixed'

// A rating's tier colors: `fill` + `onFill` (text on that fill, ≥ 4.5:1 — rating badges).
// Unknown rating (null) -> undefined: callers pick the fallback (`?? theme.chartText`, or inherit)
// A known (number) rating always has a tier; only null gives undefined
export function ratingTierColors(v: number, theme: Theme, scale?: RatingScale): Theme['tiers'][Tier]
export function ratingTierColors(
  v: number | null,
  theme: Theme,
  scale?: RatingScale
): Theme['tiers'][Tier] | undefined
export function ratingTierColors(
  v: number | null,
  theme: Theme,
  scale: RatingScale = FIXED_RATING_SCALE
): Theme['tiers'][Tier] | undefined {
  return v == null ? undefined : theme.tiers[tier(v, scale.high, scale.mid)]
}
export const ratingColor = (
  v: number | null,
  theme: Theme,
  scale: RatingScale = FIXED_RATING_SCALE
): string | undefined => ratingTierColors(v, theme, scale)?.fill
export const completionColor = (v: number, theme: Theme): string =>
  theme.tiers[tier(v, 75, 40)].fill

// A show's mark since the last visit (ShowCard's corner tag): new → success, updated → warning
export type SinceVisitMark = 'new' | 'updated'
const SINCE_VISIT_TIER: Record<SinceVisitMark, Tier> = { new: 'success', updated: 'warning' }
export const sinceVisitColors = (mark: SinceVisitMark, theme: Theme): Theme['tiers'][Tier] =>
  theme.tiers[SINCE_VISIT_TIER[mark]]

// Style for every KNOWN_STATUSES entry (types/series.ts) — a missing one fails to compile: hex (Progress strokeColor, Status donut/bars) +
// antd Tag color. Each hex is its tag preset's -6 shade (Ended: neutral grey for 'default'),
// so a status looks the same as a bar and as a Tag.
// label = full display name (TMDB's text today; filters / URL keep the raw status), short = badge word,
// onHex = text color on a solid `hex` badge (≥ 4.5:1, colors.test.ts), description = one-line tooltip (StatusTag). Not theme-dependent: the badge
// background is the fixed status hex.
// Literal-key access only (`STATUSES['Returning Series'].hex`) — a typo fails to compile.
// For a status read from the CSV, use statusHex / statusTagColor / statusLabel / statusShort (own-key lookup).
type StatusStyle = {
  hex: string
  tag: string
  label: string
  short: string
  onHex: string
  description: string
  // Nothing has aired yet (e.g. left out of the Dashboard's Newest Release)
  unaired: boolean
}

export const STATUSES = {
  'Returning Series': {
    hex: '#52c41a',
    tag: 'green',
    label: 'Returning Series',
    short: 'Airing',
    onHex: '#141414',
    description: 'More seasons expected',
    unaired: false,
  },
  Ended: {
    hex: '#8c8c8c',
    tag: 'default',
    label: 'Ended',
    short: 'Ended',
    onHex: '#141414',
    description: 'Finished its run — no new episodes',
    unaired: false,
  },
  Canceled: {
    hex: '#f5222d',
    tag: 'red',
    label: 'Canceled',
    short: 'Canceled',
    onHex: '#000000',
    description: 'No further seasons planned',
    unaired: false,
  },
  'In Production': {
    hex: '#1677ff',
    tag: 'blue',
    label: 'In Production',
    short: 'In production',
    onHex: '#000000',
    description: 'Being made — not aired yet',
    unaired: false,
  },
  Planned: {
    hex: '#722ed1',
    tag: 'purple',
    label: 'Planned',
    short: 'Planned',
    onHex: '#ffffff',
    description: 'Announced, not yet in production',
    unaired: true,
  },
  Pilot: {
    hex: '#fa8c16',
    tag: 'orange',
    label: 'Pilot',
    short: 'Pilot',
    onHex: '#141414',
    description: 'Only a pilot episode so far',
    unaired: true,
  },
} as const satisfies Record<KnownStatus, StatusStyle>

// Unknown statuses get the caller's fallback (a theme chart color) — same rule on every page
export function statusHex(status: string, fallback: string): string {
  return lookup<StatusStyle>(STATUSES, status)?.hex ?? fallback
}

// A status color drawn on a theme surface (status chart + legend, Dashboard Watch Status bars,
// status icons): its hue kept, lightness shifted only as far as needed to reach `floor` on every
// surface — unchanged where the standard hex already passes. Pure, with the surfaces passed in, so
// this module never pulls in antd's token derivation: components call themeStatusColor
// (antdTheme.ts), which binds the theme's surfaces and floor. Unknown statuses: the fallback chart
// color, which already passes (a no-op shift). Not for the poster badge (on the image: hex / onHex).
// `avoid` (the theme's tier fills and star): a known status keeps shifting until it is also
// STATUS_MIN_DELTA_E away from each, so a status never reads as a rating / completion tier.
export const STATUS_MIN_DELTA_E = 15
export function statusColor(
  status: string,
  surfaces: readonly string[],
  floor: number,
  fallback: string,
  avoid: readonly string[] = []
): string {
  const hex = lookup<StatusStyle>(STATUSES, status)?.hex
  if (hex === undefined) return withContrast(fallback, surfaces, floor)
  return withContrast(hex, surfaces, floor, (c) =>
    avoid.every((a) => deltaE(c, a) >= STATUS_MIN_DELTA_E)
  )
}

// What a status color on a theme surface must stay apart from
export const statusAvoidColors = (theme: Theme): string[] => [
  ...Object.values(theme.tiers).map((t) => t.fill),
  theme.star,
]

// Non-text contrast floor (WCAG 1.4.11) unless the theme declares a stricter one (High Contrast)
const GRAPHICS_FLOOR = 3
export const statusFloor = (theme: Theme): number => theme.graphicsFloor ?? GRAPHICS_FLOOR

// The "Dropped" chip (Shows grid card, Show Detail hero): one look everywhere
export const droppedChipColors = (theme: Theme) => ({
  background: theme.headerBg,
  color: theme.chartText,
  borderColor: theme.borderColor,
})

export function statusTagColor(status: string): string {
  return lookup<StatusStyle>(STATUSES, status)?.tag ?? 'default'
}

// A known status with nothing aired yet (Planned / Pilot); an unknown status counts as aired
export function isUnairedStatus(status: string): boolean {
  return lookup<StatusStyle>(STATUSES, status)?.unaired ?? false
}

// Display name / badge word for a CSV status; an unknown status shows as itself
export function statusLabel(status: string): string {
  return lookup<StatusStyle>(STATUSES, status)?.label ?? status
}

export function statusShort(status: string): string {
  return lookup<StatusStyle>(STATUSES, status)?.short ?? status
}

// One-line explanation of a known status; unknown → undefined (no tooltip)
export function statusDescription(status: string): string | undefined {
  return lookup<StatusStyle>(STATUSES, status)?.description
}

// Known statuses in STATUSES order, then unknown ones alphabetically (deduped)
export function sortStatuses(statuses: Iterable<string>): string[] {
  const rank = (s: string) => {
    const i = (KNOWN_STATUSES as readonly string[]).indexOf(s)
    return i === -1 ? KNOWN_STATUSES.length : i
  }
  return Array.from(new Set(statuses)).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
}

// ── Poster placeholder ───────────────────────────────────────────────────────────────────────
// A show without a poster: initials over a gradient from its first known genre's chart color
// (KNOWN_GENRES order → stable across libraries) toward the placeholder background — opaque stops,
// the tint backed off until the initials reach POSTER_TEXT_CONTRAST on both (tintWithContrast).
// No known genre (or a non-hex color) → the plain background. Cached per (tint, background): a
// theme has ~10 distinct results, drawn on every placeholder card.
const POSTER_TINT = 0.45
export const POSTER_TEXT_CONTRAST = 3 // large decorative text
type PosterPlaceholderColors = ReturnType<typeof tintWithContrast>

const KNOWN_GENRE_INDEX = new Map<string, number>(KNOWN_GENRES.map((g, i) => [g, i]))
const placeholderCache = new Map<string, PosterPlaceholderColors>()

export function posterPlaceholderColors(
  genres: readonly string[],
  chartColors: Theme['chartColors'],
  bg: string
): PosterPlaceholderColors {
  const i = genres.map((g) => KNOWN_GENRE_INDEX.get(g)).find((x) => x !== undefined)
  if (i === undefined) return { from: bg, to: bg, text: readableTextOn(bg) }
  const tint = paletteAt(chartColors, i)
  const key = `${tint}|${bg}`
  let colors = placeholderCache.get(key)
  if (!colors) {
    colors = tintWithContrast(bg, tint, POSTER_TINT, POSTER_TEXT_CONTRAST)
    placeholderCache.set(key, colors)
  }
  return colors
}
