import { KNOWN_STATUSES, type KnownStatus, type TvGenre } from '../types/series'
import { lookup } from '../utils/lookup'
import type { Theme, Tier } from '../themes'

// Semantic color tables and tier math: genres, rating / completion tiers, statuses

// Tag color per TMDB TV genre — a genre added to KNOWN_GENRES without a color fails to compile.
// The nine common genres get distinct presets; rare ones share within a family (factual, family,
// rare dramas). No common genre uses the red / green of the two frequent statuses (Canceled /
// Returning Series), and Action & Adventure (the most common next to a Canceled tag) stays clear of
// the reddish presets. With 11 presets and 5 taken by statuses, some common genres still share a
// preset with a rare status (Drama / In Production blue, Animation / Planned purple, Action /
// Pilot orange) — palette-collision-check decides whether that matters. Unknown genres: 'default'.
const GENRE_COLORS = {
  'Drama': 'blue',
  'Sci-Fi & Fantasy': 'geekblue',
  'Action & Adventure': 'orange',
  'Animation': 'purple',
  'Comedy': 'gold',
  'Crime': 'magenta',
  'Mystery': 'cyan',
  'Documentary': 'lime',
  'News': 'lime',
  'Reality': 'lime',
  'Talk': 'lime',
  'Family': 'volcano',
  'Kids': 'volcano',
  'War & Politics': 'orange',
  'Western': 'orange',
  'Soap': 'magenta',
} as const satisfies Record<TvGenre, string>

// The genres most libraries are made of (each its own color) — tests check they stay distinct
export const COMMON_GENRES = [
  'Drama', 'Sci-Fi & Fantasy', 'Action & Adventure', 'Animation', 'Comedy', 'Crime', 'Mystery', 'Documentary', 'Family',
] as const satisfies readonly TvGenre[]

export function genreTagColor(genre: string): string {
  return lookup<string>(GENRE_COLORS, genre) ?? 'default'
}

// Good / medium / poor by threshold — pure; colors come from the active theme's `tiers`
export const tier = (v: number, high: number, mid: number): Tier =>
  v >= high ? 'success' : v >= mid ? 'warning' : 'danger'

// A rating's tier colors: `fill` + `onFill` (text on that fill, ≥ 4.5:1 — rating badges).
// Unknown rating (null) -> undefined: callers pick the fallback (`?? theme.chartText`, or inherit)
export const ratingTierColors = (v: number | null, theme: Theme): Theme['tiers'][Tier] | undefined =>
  v == null ? undefined : theme.tiers[tier(v, 8, 6)]
export const ratingColor = (v: number | null, theme: Theme): string | undefined => ratingTierColors(v, theme)?.fill
export const completionColor = (v: number, theme: Theme): string => theme.tiers[tier(v, 75, 40)].fill

// Colors for every KNOWN_STATUSES entry (types/series.ts) — a missing one fails to compile: hex (Progress strokeColor, Status donut/bars) +
// antd Tag color. Each hex is its tag preset's -6 shade (Ended: neutral grey for 'default'),
// so a status looks the same as a bar and as a Tag.
// Literal-key access only (`STATUSES['Returning Series'].hex`) — a typo fails to compile.
// For a status read from the CSV, use statusHex / statusTagColor (own-key lookup).
type StatusStyle = { hex: string; tag: string }

export const STATUSES = {
  'Returning Series': { hex: '#52c41a', tag: 'green' },
  'Ended': { hex: '#8c8c8c', tag: 'default' },
  'Canceled': { hex: '#f5222d', tag: 'red' },
  'In Production': { hex: '#1677ff', tag: 'blue' },
  'Planned': { hex: '#722ed1', tag: 'purple' },
  'Pilot': { hex: '#fa8c16', tag: 'orange' },
} as const satisfies Record<KnownStatus, StatusStyle>

// Unknown statuses get the caller's fallback (a theme chart color) — same rule on every page
export function statusHex(status: string, fallback: string): string {
  return lookup<StatusStyle>(STATUSES, status)?.hex ?? fallback
}

export function statusTagColor(status: string): string {
  return lookup<StatusStyle>(STATUSES, status)?.tag ?? 'default'
}

// Known statuses in STATUSES order, then unknown ones alphabetically (deduped)
export function sortStatuses(statuses: Iterable<string>): string[] {
  const rank = (s: string) => {
    const i = (KNOWN_STATUSES as readonly string[]).indexOf(s)
    return i === -1 ? KNOWN_STATUSES.length : i
  }
  return [...new Set(statuses)].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
}
