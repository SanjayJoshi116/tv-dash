## Why

`ShowDetailPage` still reads antd's `Grid.useBreakpoint()` — empty on the first render — while its placeholder `ShowDetailSkeleton` uses our first-render-correct `useBreakpoints()`, and both re-type the hero formulas (`screens.xl ? 260 : screens.md ? 200 : '100%'`, `flexDirection: screens.md ? 'row' : 'column'`). The page and its placeholder can disagree on the first frame, and the hero's poster *fallback* already disagrees (200px at `xl`, not 260). Separately, every `useBreakpoints()` consumer makes 6 `useMediaQuery` subscriptions and creates 6 new `MediaQueryList`s per render. First of seven sequential changes from `IDEAS.md` → Hooks; covers P1 "`useBreakpoints` everywhere a layout follows breakpoints" and "One shared breakpoint store".

## What Changes

- Show Detail's hero (poster, poster fallback, row / column direction) follows the same breakpoints as its placeholder from the first frame, through one shared hero-layout helper used by both. The poster fallback gets the poster's width at `xl` (260px).
- The other layout callers of antd's hook — `StatsScopeBar`, `CustomizeDrawer`, `QuickSwitcherButton`, `ThemeToggle` — switch to `useBreakpoints()` (first render correct). `AppLayout` and `FilterBar` keep antd's hook on purpose (documented reasons unchanged).
- `useBreakpoints()` reads one module-level breakpoint store: one cached `MediaQueryList` per query, one frozen `Screens` object per change, one `useSyncExternalStore` per consumer, no allocation per render.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `loading-skeletons`: new requirement — the Show Detail placeholder's hero matches the loaded hero at every width from the first frame.

## Impact

- `src/hooks/useBreakpoints.ts` (store-backed), new `src/utils/breakpointStore.ts` (or inside the hook module), `src/utils/responsiveColumns.ts` (`Screens` type no longer derived from antd's hook return), new `heroLayout(screens)` helper (`src/pages/showDetail/heroLayout.ts`, imported by the skeleton — a constants-only module, so the main bundle stays free of page code).
- `ShowDetailPage.tsx`, `ShowDetailSkeleton.tsx`, `StatsScopeBar.tsx`, `CustomizeDrawer.tsx`, `QuickSwitcherButton.tsx`, `ThemeToggle.tsx`.
- Tests: `useBreakpoints.test.ts` (shared lists, stable object, live change, no `matchMedia`), a `heroLayout` unit test; e2e `skeletons.spec.ts` gains a Show Detail hero-position check.
- Docs: `Claude_History.md` + `CLAUDE.md` if a rule changed (ShowGrid columns paragraph: which callers keep antd's hook), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, version 0.4.89.
