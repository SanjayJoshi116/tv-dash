import {
  DASHBOARD_SECTIONS,
  DEFAULT_LAYOUT,
  isSectionId,
  sectionDef,
  type DashboardColumn,
  type DashboardLayout,
  type LayoutEntry,
  type SectionId,
} from '../pages/dashboard/sections'

// Saved Dashboard layout (`dashboardLayout` in tvdash-settings): pure parse / edit helpers.

// Repairs an untrusted saved value: not an array → default; entries with an unknown id dropped;
// a repeated id kept once (first wins); non-boolean `visible` → true; sections missing from the
// saved list (e.g. added by a later version) inserted visible at their default position.
export function parseDashboardLayout(raw: unknown): DashboardLayout {
  if (!Array.isArray(raw)) return DEFAULT_LAYOUT
  const out: LayoutEntry[] = []
  const seen = new Set<SectionId>()
  for (const e of raw) {
    if (typeof e !== 'object' || e === null) continue
    const { id, visible } = e as { id?: unknown; visible?: unknown }
    if (!isSectionId(id) || seen.has(id)) continue
    seen.add(id)
    out.push({ id, visible: typeof visible === 'boolean' ? visible : true })
  }
  DASHBOARD_SECTIONS.forEach((s, i) => {
    if (seen.has(s.id)) return
    // Right after the nearest section that precedes it in the default order, else first
    let at = 0
    for (let p = i - 1; p >= 0; p--) {
      const prev = DASHBOARD_SECTIONS[p]
      const idx = prev ? out.findIndex((e) => e.id === prev.id) : -1
      if (idx !== -1) {
        at = idx + 1
        break
      }
    }
    out.splice(at, 0, { id: s.id, visible: true })
    seen.add(s.id)
  })
  return out
}

// Swaps the section with the previous / next entry of the same column (hidden ones included, so a
// hidden section keeps its slot). At the column's end → the same layout.
export function moveSection(
  layout: DashboardLayout,
  id: SectionId,
  dir: 'up' | 'down'
): DashboardLayout {
  const i = layout.findIndex((e) => e.id === id)
  const self = layout[i]
  if (!self) return layout
  const column = sectionDef(id).column
  const step = dir === 'up' ? -1 : 1
  for (let j = i + step; j >= 0 && j < layout.length; j += step) {
    const other = layout[j]
    if (!other || sectionDef(other.id).column !== column) continue
    const next = [...layout]
    next[i] = other
    next[j] = self
    return next
  }
  return layout
}

export function setVisible(
  layout: DashboardLayout,
  id: SectionId,
  visible: boolean
): DashboardLayout {
  return layout.map((e) => (e.id === id ? { ...e, visible } : e))
}

// One column's entries, in layout order
export const columnEntries = (layout: DashboardLayout, column: DashboardColumn): LayoutEntry[] =>
  layout.filter((e) => sectionDef(e.id).column === column)
