import type { CSSProperties } from 'react'
import type { Screens } from '../utils/responsiveColumns'
import type { Theme } from '../types/theme'

// Layout constants: sizes, spacing, grid columns and the shared card look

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
// Show Detail list caps: Cast tags (then "+N more") and Keyword tags
export const SHOW_DETAIL_LIMITS = { actors: 15, keywords: 20 } as const

export const SHOW_GRID_COLUMNS = { xxl: 8, xl: 6, lg: 6, md: 4, sm: 3, base: 2 } as const
// A router link wrapping a card / row: block, the content's own color, no underline (ShowLink,
// linked StatCards). Focus ring stays the browser's default <a> outline.
export const PLAIN_LINK: CSSProperties = {
  display: 'block',
  color: 'inherit',
  textDecoration: 'none',
}

// Statistics tiles (StatsBar and StatisticsSkeleton).
// 6 across only from xxl: at xl (sidebar open) six compact tiles fall below ~170px
export const STATS_BAR_COLUMNS = { xxl: 6, xl: 5, md: 4, base: 2 } as const

// Statistics chart height (ChartsSection and StatisticsSkeleton)
export const chartHeight = (screens: Partial<Screens>): number => (screens.md ? 280 : 220)

// Font sizes by role (inline styles; antd's own text sizes come from its tokens). One-off sizes
// (16 / 18 / 20 / 22 / 28 / 48: hero, overlay headline, nav icons, empty-state art) stay literal at
// their call site.
export const FONT = {
  micro: 10, // dense tags, tiny inline icons
  caption: 11, // chart axis ticks, meta lines, small tags
  small: 12, // secondary text, tooltips
  body: 13, // compact list titles, body text in compact cards
  emphasis: 14, // titles in compact cards, key figures
  stat: 20, // stat numbers (StatCard)
} as const

// `inner` (10) is the inner-gutter step: card-to-card spacing inside a section, and the compact
// rows it holds (section title gap, poster-to-text gap)
export const SPACING = { xs: 4, sm: 8, inner: 10, md: 12, lg: 16, xl: 24 } as const

// Row gutters ([horizontal, vertical]): `outer` between sections' cards, `inner` inside a section.
// Mutable tuple type because antd's `gutter` prop wants one; frozen so a stray mutation throws.
type Gutter = [number, number]
export const GUTTER: Readonly<{ outer: Gutter; inner: Gutter }> = Object.freeze({
  outer: Object.freeze([SPACING.lg, SPACING.lg]) as Gutter,
  inner: Object.freeze([SPACING.inner, SPACING.inner]) as Gutter,
})
export const SECTION_GAP = 24
// A vertical run of sections spaced by SECTION_GAP (Dashboard groups and their skeleton)
export const SECTION_STACK = { display: 'flex', flexDirection: 'column', gap: SECTION_GAP } as const

export function cardShadow(theme: Pick<Theme, 'card'>): string {
  return theme.card.shadow
}

// Standard card look (radius + shadow, owned by the theme) — spread into a Card's style
export function cardStyle(theme: Pick<Theme, 'card'>): { borderRadius: number; boxShadow: string } {
  return { borderRadius: theme.card.radius, boxShadow: theme.card.shadow }
}
