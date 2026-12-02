## Context

`useBreakpoints()` (`src/hooks/useBreakpoints.ts`, v0.4.84) builds `Screens` from six `useMediaQuery` calls with min-widths from antd's token; `useMediaQuery`'s `getSnapshot` calls `window.matchMedia(query)` on every render and its `subscribe` creates another list. `Screens` is typed as `ReturnType<typeof Grid.useBreakpoint>` (all keys optional). Show Detail's hero formulas live inline in both `ShowDetailPage` (lines ~213–237) and `ShowDetailSkeleton`.

## Goals / Non-Goals

**Goals:** one source for the hero layout; first-render-correct breakpoints for every layout caller except the two documented antd ones; no per-render `matchMedia` calls.

**Non-Goals:** changing `AppLayout` / `FilterBar` (their desktop-first `screens.sm === false` / `broken` logic is deliberate); changing `useMediaQuery` for other queries (theme, reduced motion, hover).

## Decisions

- **Store shape:** a module-level `createBreakpointStore(queries)` keyed by the six query strings (built from antd's token once — the token's screen sizes are static across themes; the store is keyed by the joined query list, so a different token would get its own store). `subscribe` lazily creates one `MediaQueryList` per query on first subscriber and attaches one `change` listener each; `getSnapshot` returns a cached frozen `Screens` recomputed only in the `change` handler (and on first read). Last unsubscribe detaches the listeners but keeps the lists. No `matchMedia` → a frozen all-`false` object, same as today. Alternative — memoize inside `useMediaQuery` per query: still six subscriptions per consumer; rejected.
- **`Screens` type:** own `Record<Breakpoint, boolean>` (`xs | sm | md | lg | xl | xxl`) in `responsiveColumns.ts`, required keys. antd's optional type remains assignable where `responsiveColumns` is called with antd screens (none after this change; keep the parameter as `Partial<Screens>` to stay lenient).
- **Hero helper:** `heroLayout(screens) → { direction: 'row' | 'column'; posterWidth: number | '100%' }` in `src/pages/showDetail/heroLayout.ts` — plain TS, imports only the type, so the skeleton (main bundle) can import it without pulling page code. Both the `<img>` and the fallback `div` use `posterWidth` (the fallback was 200 at `xl` — unified to 260, the spec's "no poster" scenario).
- **Other callers:** `StatsScopeBar` / `CustomizeDrawer` / `QuickSwitcherButton` / `ThemeToggle` read `useBreakpoints()`. Their first render becomes correct instead of mobile-first-then-desktop; on phones nothing changes (antd's empty object already read as "below md").

## Risks / Trade-offs

- [Desktop callers now render desktop layout at once instead of flashing the compact one] → that's the intent; e2e at 375 / 1280px for those controls already exist (`statistics` 375px popover, `theme`, `quick-switcher` 375px).
- [A module store outlives tests] → the store holds only `MediaQueryList`s; tests re-stub `matchMedia`, so the cache is keyed by `window.matchMedia` identity (a new stub builds a new store) — no test-only reset export.
