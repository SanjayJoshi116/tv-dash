## Context

- `BottomNav`: `visible` state + `visibleRef` + `lastScrollY`; one effect re-shows on `pathname`; another subscribes to `scrollRef`'s `scroll` (passive) with `ignoreUntil = scrollTop > 0 ? now + 800 : 0`, `y < 24 || delta < -8 → show`, `delta > 8 → hide`. The tap-to-top path also calls `setVisible(true)`.
- `ShowDetailPage`: a `ResizeObserver` on the overview `<p>` sets `overviewOverflows = scrollHeight > clientHeight + 1`, skipped while expanded, keyed on `[series?.overview, overviewExpanded]`.
- `AppLayout`: `loadSidebarCollapsed()` + `handleCollapse` writing `SIDEBAR_KEY` in `try`.
- Columns: `responsiveColumns(screens, tiers)` (`constants/ui.ts`) with `Grid.useBreakpoint()`; antd's hook starts `{}` and fills in an effect, so the first render of every remount is "no breakpoint" → `tiers.base`. `useMediaQuery` (`useSyncExternalStore`) is already correct on the first render.

## Goals / Non-Goals

**Goals:** behavior-preserving extraction with focused tests; first-render-correct breakpoints for column / height consumers.

**Non-Goals:** migrating every `Grid.useBreakpoint()` caller (`AppLayout`'s `broken`, `FilterBar`'s `screens.sm === false` desktop-first trick, `ThemeToggle`, `QuickSwitcherButton`, `StatsScopeBar`, `CustomizeDrawer` keep antd's hook — their first-render default is deliberate or harmless); changing any threshold.

## Decisions

- **`useBreakpoints()`** returns antd's `Screens` shape from one `useMediaQuery` per breakpoint, with the min-widths read from antd's token (`theme.useToken().token.screenSMMin` …) so they can never disagree with antd's own grid. `useResponsiveColumns(tiers)` = `responsiveColumns(useBreakpoints(), tiers)`; `responsiveColumns` (pure) moves to `src/utils/responsiveColumns.ts`, tier tables stay in constants. `chartHeight(screens)` keeps its signature and is fed `useBreakpoints()` where it's used. Alternative — a single `matchMedia` listener computing all breakpoints: fewer listeners but a second media-query implementation next to `useMediaQuery`; rejected.
- **`useScrollDirection(ref, { threshold = 8, topZone = 24, ignoreMs = 800, resetKey })`** → `[visible, show()]`. `resetKey` (the pathname) replaces `BottomNav`'s re-show effect (kept as a plain effect with the documented set-state-in-effect suppression — the render-time pattern misbehaves under StrictMode here); `show()` serves the tap-to-top path. The state-only-on-change ref stays inside.
- **`useClampOverflow(ref, { enabled, deps })`** → boolean; `enabled: false` (expanded) skips observing and keeps the last value, as today. Returns `false` without `ResizeObserver`.
- **`useSidebarCollapsed()`** — lazy initial read, write on set, both in `try`; key stays `SIDEBAR_KEY` from `settings.ts` (CLAUDE.md's intentional separate key).

## Risks / Trade-offs

- [antd's breakpoint token names differ between versions] → read via the token object in one place; the hook test pins the 6 queries against the installed antd.
- [More `matchMedia` listeners] → six per consumer, cheap; `useSyncExternalStore` unsubscribes on unmount.
- [jsdom tests for components that now call `useBreakpoints`] → `stubMatchMedia` already exists and is used by `renderWithTvData` consumers.
