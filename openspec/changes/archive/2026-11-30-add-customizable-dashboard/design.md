## Context

After `refactor-page-structure` (+ milestones / insights), `DashboardPage` composes section components in a fixed two-column layout (main `Col` / side `Col`, stacking below `lg`). Persistence: `getSettings()` / `saveSetting()`, callers type-check every field; `resetSettings()` removes the whole `tvdash-settings` key. Sections that render nothing for empty data (e.g. Continue Watching with no in-progress shows) already return `null`.

## Goals / Non-Goals

**Goals:** one section table drives render + panel; robust parsing; no drag-and-drop dependency.

**Non-Goals:** moving sections between columns; resizing; per-device layouts; cross-tab live sync (applies on the next Dashboard mount, like Shows filters).

## Decisions

- **Table:** `DASHBOARD_SECTIONS = [{ id: 'stats', label: 'Summary', column: 'top' }, …] as const`; `SectionId` derived. `DashboardPage` maps ids → elements in a `Record<SectionId, ReactNode>` (a new section without a renderer fails to compile).
- **Columns (revised during apply):** four groups, not two — `top` (full width: Summary, What should I watch?, Milestones), `main` / `side` (the two columns from `lg`), `bottom` (full width: Explore). Putting the stat row in `main` would have squeezed it into 2/3 width and changed the default look. Moves stay within a group; the panel lists the groups in this order. The picker gets its own section (it used to sit under the stat row) and keeps its tucked `-8px` offset only directly under Summary.
- **Spacing:** each group is a flex column with `gap: SECTION_GAP`, and sections drop their own outer margins, so any order spaces evenly; a section with nothing to show (Continue Watching, Insights) is skipped, not wrapped, so it leaves no gap. `InsightsCard` keeps its margin for Statistics and takes a `style` override here.
- **Saved shape:** `{ id, visible }[]` (ordered). `parseDashboardLayout(raw)`: not an array → default; keep entries with a known `id` (own-key / `includes` check) and boolean `visible` (non-boolean → `true`); dedupe first-wins; append missing ids at their default index. Pure, tested.
- **Moves:** `moveSection(layout, id, dir)` swaps with the previous / next entry **of the same column** (hidden ones included, so a hidden section keeps its slot). Stats row stays first-in-main by default but is movable like any other.
- **UI:** `Drawer` (`placement="right"`, full width below `md`) titled "Customize dashboard"; per section a `Switch` (`id="dash-section-<id>"`, labelled by the section name) and two `Button`s with `ArrowUpOutlined` / `ArrowDownOutlined` and `aria-label` "Move <name> up" (disabled at the ends). Grouped by column with sub-headings. Saves immediately (no debounce: discrete clicks). Focus stays on the pressed button after a move (React keeps the same element key).
- **Empty state:** antd `Empty` inline in the page (convention) with a "Customize" button.

## Risks / Trade-offs

- [Up/down buttons are slower than drag] → fine for ~10 items; accessible by default.
- [Column assignment fixed] → keeps the responsive layout intact; revisit only if requested.
