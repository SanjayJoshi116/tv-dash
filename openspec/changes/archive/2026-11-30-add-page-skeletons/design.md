## Context

Two loading moments per page: route `HydrateFallback` (page code chunk loading on first visit; static `LoadingState` today) and `DataGate`'s loading branch (CSV). Later navigations keep the old page and show `NavProgress`, so skeletons only appear on first load / CSV refetch. `ShowGrid` columns come from `responsiveColumns(screens, …)`. Reduced motion via `usePrefersReducedMotion()`; antd `Skeleton` `active` = shimmer.

## Goals / Non-Goals

**Goals:** match the outer layout (rows / cols / heights), not every pixel; tiny skeleton modules in the main bundle.

**Non-Goals:** skeletons for NotFound / error pages; streaming partial data.

## Decisions

- **antd `Skeleton` building blocks** (`Skeleton.Node`, `Skeleton.Input`, `Skeleton.Image`, `Skeleton` paragraph) inside the same `Row` / `Col` / `Card` structure and spacing constants (`SECTION_GAP`, `[16,16]` gutters) the pages use — keeps theming via `ConfigProvider` (no hardcoded greys).
- **Shared grid math (revised during apply):** `SHOW_GRID_COLUMNS` (and `STATS_BAR_COLUMNS`) live in `constants/ui.ts`, not `ShowGrid` — the skeleton is in the main bundle and importing `ShowGrid` would pull `ShowCard` in with it. `ShowGrid` / `StatsBar` and the skeletons read the same maps; placeholder count = two rows of the column count (always ≤ `DEFAULT_PAGE_SIZE`).
- **Wrapper:** `<div role="status" aria-busy="true" aria-live="polite"><span visually-hidden>Loading…</span><div aria-hidden="true">…shapes…</div></div>`; visually-hidden via inline style (clip / 1px), no CSS file.
- **Where wired:** page table (`single-route-table`) gets `skeleton` per page (a component type — `pages.ts` stays JSX-free) → route `HydrateFallback`; each page passes the same skeleton as `DataGate fallback`. `LoadingState` remains `DataGate`'s default (no fallback passed). The wrapper carries `className="page-skeleton"` as a stable test hook (no CSS attached).
- **Bundle:** skeleton files import only antd pieces already in the main chunk; check `vite build` chunk sizes before / after (< 3 KB gz added).

## Risks / Trade-offs

- [Skeleton drifts from the real layout over time] → each skeleton lives next to the page structure it mirrors; e2e compares bounding boxes of the first stat tile / first grid cell placeholder vs. loaded (± 8px).
- [Skeleton during refetch hides stale data] → pages already clear data on refetch (CLAUDE.md); unchanged.
