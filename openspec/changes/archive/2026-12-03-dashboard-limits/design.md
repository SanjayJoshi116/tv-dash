## Context

`DASHBOARD_SECTIONS` (`pages/dashboard/sections.ts`) is plain data, `as const satisfies readonly {…}[]`, consumed by the page, the Customize panel and `parseDashboardLayout`.

## Goals / Non-Goals

**Goals:** every list cap named once, next to what it caps; slice and "+N more" agree.
**Non-Goals:** user-configurable limits; changing values.

## Decisions

- **`limit?: number` on section rows** — the customizable Dashboard already has one row per section, so the cap lives with its section (idea's suggestion). Sections without a list (stats, picker, milestones, highlights, insights, explore) omit it. `sectionLimit(id: ListSectionId)` is typed to the ids that have one, so a missing limit is a compile error, not `undefined`.
- **Show Detail caps** are not Dashboard sections → `SHOW_DETAIL_LIMITS` in `constants/layout.ts`.
- **Skeletons:** any skeleton that renders N placeholder rows for these lists reads the same limit (check `DashboardSkeleton`; today it may hard-code its own counts).
- Rejected: one global `LIMITS` object — splits the cap from the section table that owns it.

## Risks / Trade-offs

- [Typing `ListSectionId` from a const table is fiddly] → derive with `Extract<SectionDef, { limit: number }>['id']`.
