import type { CSSProperties } from 'react'
import type { Grid } from 'antd'
import type { GenreMode, Progress, SortKey } from '../types/filters'
import type { MineFilter } from '../types/personal'
import { KNOWN_STATUSES, type KnownStatus } from '../types/series'
import { lookup } from '../utils/lookup'
import type { Theme, Tier } from '../themes'

type Screens = ReturnType<typeof Grid.useBreakpoint>

// Hidden on screen, still read by screen readers (no CSS file: the clip pattern inline) — skeleton
// labels, the Shows grid's keyboard hint
export const VISUALLY_HIDDEN = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
} as const

// Shows grid columns per breakpoint — ShowGrid and ShowsSkeleton (so the placeholder grid has the
// loaded column count). Here, not in ShowGrid: the skeleton is in the main bundle, ShowGrid isn't.
export const SHOW_GRID_COLUMNS = { xxl: 8, xl: 6, lg: 6, md: 4, sm: 3, base: 2 } as const
// Statistics tiles (StatsBar and StatisticsSkeleton)
// A router link wrapping a card / row: block, the content's own color, no underline (ShowLink,
// linked StatCards). Focus ring stays the browser's default <a> outline.
export const PLAIN_LINK: CSSProperties = { display: 'block', color: 'inherit', textDecoration: 'none' }

// 6 across only from xxl: at xl (sidebar open) six compact tiles fall below ~170px
export const STATS_BAR_COLUMNS = { xxl: 6, xl: 5, md: 4, base: 2 } as const

// Stat tile definitions (StatCard `info`) — shared by Statistics' StatsBar and the Dashboard tiles
export const STATS_TILE_INFO = {
  avgRating: 'Mean TMDB rating of the shows that have one (unrated shows are left out).',
  completion: 'Episodes watched divided by total episodes, across all shows — long shows weigh more.',
  hours: 'Total runtime watched (episodes watched × episode runtime), all shows.',
  runtime: 'Mean episode length of the shows with a known runtime.',
  topGenre: 'The genre with the most watch time (a show counts for each of its genres).',
} as const

// Statistics chart height (ChartsSection and StatisticsSkeleton)
export const chartHeight = (screens: Screens): number => (screens.md ? 280 : 220)

export function responsiveColumns(
  screens: Screens,
  tiers: { xxl?: number; xl?: number; lg?: number; md?: number; sm?: number; base: number }
): number {
  if (screens.xxl && tiers.xxl !== undefined) return tiers.xxl
  if (screens.xl && tiers.xl !== undefined) return tiers.xl
  if (screens.lg && tiers.lg !== undefined) return tiers.lg
  if (screens.md && tiers.md !== undefined) return tiers.md
  if (screens.sm && tiers.sm !== undefined) return tiers.sm
  return tiers.base
}


const GENRE_COLORS: Record<string, string> = {
  Animation: 'purple',
  Action: 'red',
  'Action & Adventure': 'red',
  Comedy: 'gold',
  Drama: 'blue',
  Fantasy: 'geekblue',
  'Sci-Fi & Fantasy': 'geekblue',
  Mystery: 'cyan',
  Thriller: 'volcano',
  Romance: 'pink',
  Horror: 'magenta',
  Adventure: 'orange',
}

export function genreTagColor(genre: string): string {
  return lookup(GENRE_COLORS, genre) ?? 'default'
}

// Record<SortKey, …> so a new SortKey without a label fails to compile. Single source for
// FilterBar's options and ShowsPage's saved-value validation (insertion order = menu order).
const SORT_LABELS: Record<SortKey, string> = {
  // Direction-free: the direction toggle next to the menu (and table headers) set it
  recentFirst: 'Recently watched',
  voteAverage: 'Rating',
  myRating: 'My rating',
  popularity: 'Popularity',
  firstAirYear: 'Year',
  totalRuntimeWatched: 'Watch time',
  progress: 'Progress',
  episodesWatched: 'Episodes watched',
  name: 'Name',
}
export const SORT_OPTIONS = (Object.keys(SORT_LABELS) as SortKey[]).map(value => ({ label: SORT_LABELS[value], value }))

// Progress filter options (FilterBar select + chip) — a new Progress value without a label fails
// to compile; 'all' is the cleared select, not an option
export const PROGRESS_LABELS: Record<Exclude<Progress, 'all'>, string> = {
  notStarted: 'Not started',
  inProgress: 'In progress',
  completed: 'Completed',
}
export const PROGRESS_OPTIONS = (Object.keys(PROGRESS_LABELS) as Exclude<Progress, 'all'>[]).map(value => ({ label: PROGRESS_LABELS[value], value }))

// Shows "Mine" filter (personal data) — select options + chip labels
export const MINE_LABELS: Record<MineFilter, string> = { favorites: 'Favorites', rated: 'Rated by me', dropped: 'Dropped' }
export const MINE_OPTIONS = (Object.keys(MINE_LABELS) as MineFilter[]).map(value => ({ label: MINE_LABELS[value], value }))

// Genre match mode Segmented (Shows "More filters" + Statistics scope)
export const GENRE_MODE_OPTIONS: { label: string; value: GenreMode }[] = [
  { label: 'All genres', value: 'all' },
  { label: 'Any genre', value: 'any' },
]

export const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const
export const SECTION_GAP = 24
// A vertical run of sections spaced by SECTION_GAP (Dashboard groups and their skeleton)
export const SECTION_STACK = { display: 'flex', flexDirection: 'column', gap: SECTION_GAP } as const

// Good / medium / poor by threshold — pure; colors come from the active theme's `tiers`
export const tier = (v: number, high: number, mid: number): Tier =>
  v >= high ? 'success' : v >= mid ? 'warning' : 'danger'

// A rating's tier colors: `fill` + `onFill` (text on that fill, ≥ 4.5:1 — rating badges).
// Unknown rating (null) -> undefined: callers pick the fallback (`?? theme.chartText`, or inherit)
export const ratingTierColors = (v: number | null, theme: Theme): Theme['tiers'][Tier] | undefined =>
  v == null ? undefined : theme.tiers[tier(v, 8, 6)]
export const ratingColor = (v: number | null, theme: Theme): string | undefined => ratingTierColors(v, theme)?.fill
export const completionColor = (v: number, theme: Theme): string => theme.tiers[tier(v, 75, 40)].fill

export function cardShadow(isDark: boolean): string {
  return isDark ? '0 6px 20px rgba(0,0,0,0.35)' : '0 4px 16px rgba(30,30,63,0.08)'
}

// Standard card look (radius + shadow) — spread into a Card's style
export function cardStyle(isDark: boolean): { borderRadius: number; boxShadow: string } {
  return { borderRadius: 10, boxShadow: cardShadow(isDark) }
}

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
