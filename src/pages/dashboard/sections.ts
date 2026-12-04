// The Dashboard's sections — one row each, in default order. Drives the page's render and the
// Customize panel; DashboardPage maps every id to its element (Record<SectionId, …>), so a section
// added here without a renderer fails to compile. Plain data (no React) so utils can import it.

// `top` / `bottom` span the full width; `main` / `side` are the two columns from `lg` up (stacked
// below). Sections never change column — moves are within one.
export type DashboardColumn = 'top' | 'main' | 'side' | 'bottom'

export const DASHBOARD_COLUMNS: readonly DashboardColumn[] = ['top', 'main', 'side', 'bottom']

export const COLUMN_LABELS: Record<DashboardColumn, string> = {
  top: 'Top',
  main: 'Main column',
  side: 'Side column',
  bottom: 'Bottom',
}

// `limit` = how many shows a list section shows at most (tabs: Top Genres bars). Sections without a
// list (stats, picker, milestones, highlights, insights, explore) have none.
export const DASHBOARD_SECTIONS = [
  { id: 'stats', label: 'Summary', column: 'top' },
  { id: 'picker', label: 'What should I watch?', column: 'top' },
  { id: 'milestones', label: 'Milestones', column: 'top' },
  { id: 'highlights', label: 'Highlights', column: 'main' },
  { id: 'continue', label: 'Continue Watching', column: 'main', limit: 6 },
  { id: 'recent', label: 'Recently Watched', column: 'main', limit: 3 },
  // Shown only with favorites (personal data); older saved layouts get it here (parseDashboardLayout)
  { id: 'favorites', label: 'Favorites', column: 'main', limit: 6 },
  { id: 'insights', label: 'Insights', column: 'side' },
  { id: 'tabs', label: 'Top Genres / Status / Ratings', column: 'side', limit: 6 },
  { id: 'notStarted', label: 'Not Started', column: 'side', limit: 8 },
  { id: 'explore', label: 'Explore', column: 'bottom' },
] as const satisfies readonly {
  id: string
  label: string
  column: DashboardColumn
  limit?: number
}[]

export type SectionId = (typeof DASHBOARD_SECTIONS)[number]['id']
type SectionDef = (typeof DASHBOARD_SECTIONS)[number]

export interface LayoutEntry {
  id: SectionId
  visible: boolean
}

// Ordered; hidden sections keep their slot
export type DashboardLayout = readonly LayoutEntry[]

export const DEFAULT_LAYOUT: DashboardLayout = DASHBOARD_SECTIONS.map((s) => ({
  id: s.id,
  visible: true,
}))

// `some` over the table, not an object lookup — 'constructor' / 'toString' are not sections
export const isSectionId = (x: unknown): x is SectionId =>
  typeof x === 'string' && DASHBOARD_SECTIONS.some((s) => s.id === x)

// Built once: moves / column filters look sections up per entry
const SECTION_BY_ID = new Map<SectionId, SectionDef>(DASHBOARD_SECTIONS.map((s) => [s.id, s]))
export const sectionDef = (id: SectionId): SectionDef => SECTION_BY_ID.get(id) as SectionDef

// Sections that cap a list — sectionLimit() only takes these, so a missing limit fails to compile
type ListSectionDef = Extract<SectionDef, { limit: number }>
export type ListSectionId = ListSectionDef['id']
export const sectionLimit = (id: ListSectionId): number => (sectionDef(id) as ListSectionDef).limit
