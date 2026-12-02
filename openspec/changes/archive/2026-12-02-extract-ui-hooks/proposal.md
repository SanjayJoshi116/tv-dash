## Why

Four pieces of hook-shaped UI logic live inline in components with no unit test: `BottomNav`'s scroll-direction tracking (incl. the 800ms scroll-anchoring guard), Show Detail's `ResizeObserver` "Show more" check, `AppLayout`'s `tvdash-sidebar` read / write, and the responsive column count (`responsiveColumns` in `constants/ui.ts` over `Grid.useBreakpoint()`). The last one also causes an open bug: antd's `Grid.useBreakpoint()` is empty on a component's first render, so the Shows / Statistics skeletons can flash a single column when the route's placeholder is replaced by `DataGate`'s (BUG_BACKLOG, 2026-12-01). Sixth of nine sequential changes from `IDEAS.md` → Hooks; covers the remaining items of P1 "Extract the inlined hooks" (`useScrollDirection`, `useClampOverflow`, `useSidebarCollapsed`, `useResponsiveColumns`) and the Open follow-up "Sidebar collapse persists across desktop ↔ mobile resize".

## What Changes

- `useScrollDirection(ref, { threshold, topZone, ignoreMs })` → visible / hidden, used by `BottomNav` (same thresholds: 8px, top 24px, 800ms guard when mounted scrolled).
- `useClampOverflow(ref, deps)` → whether a clamped element truncates, used by Show Detail's overview.
- `useSidebarCollapsed()` → `[collapsed, setCollapsed]` on `SIDEBAR_KEY`, used by `AppLayout` (key and storage behavior unchanged).
- `useBreakpoints()` — the same breakpoints as antd's grid, but **correct on the first render** (synchronous media queries); `useResponsiveColumns(tiers)` on top. `ShowGrid`, `StatsBar`, the Shows / Statistics / Show Detail skeletons and `ChartsSection`'s chart height use them, so placeholders have the right column count from their first frame. The tier tables stay in `constants/ui.ts` as named values; `responsiveColumns` moves out of constants as the pure part of the hook.
- An e2e check that the sidebar's collapsed state survives desktop → mobile → desktop.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `loading-skeletons`: "Page-shaped loading placeholders" — the column count is right from the placeholder's first frame (no one-column flash).

## Impact

- New hooks in `src/hooks/` (`useScrollDirection.ts`, `useClampOverflow.ts`, `useSidebarCollapsed.ts`, `useBreakpoints.ts` with `useResponsiveColumns`); `src/components/BottomNav.tsx`, `src/pages/ShowDetailPage.tsx`, `src/components/AppLayout.tsx`, `ShowGrid`, `StatsBar`, `ChartsSection`, `src/components/skeletons/*` shrink; `src/constants/ui.ts` keeps the tier tables and `chartHeight`'s numbers.
- Tests: one jsdom test per hook (`useScrollDirection` with a scrollable div + `performance.now` stub; `useClampOverflow` with a fake `ResizeObserver`; `useSidebarCollapsed` incl. throwing storage; `useBreakpoints` first render with `stubMatchMedia`, live change, `responsiveColumns` tiers); e2e `skeletons.spec.ts` (first placeholder frame at 1280px has the loaded column count — sampled by an init-script `MutationObserver`), `mobile-nav.spec.ts` (sidebar collapse across resize); existing `mobile-nav` / `show-detail` specs unchanged.
- Docs: `CLAUDE.md`, `IDEAS.md` (remove the P1 item, the Open follow-up), `BUG_BACKLOG.md` (skeleton column flash → fixed), `CHANGELOG.md`, `features.txt`, version 0.4.84.
