## 1. Breakpoint store

- [x] 1.1 Own `Screens` type (`Record<Breakpoint, boolean>`) in `responsiveColumns.ts`; `responsiveColumns` takes `Partial<Screens>`
- [x] 1.2 Module-level breakpoint store (one cached `MediaQueryList` per query, one `change` listener each while subscribed, frozen snapshot rebuilt only on change, no `matchMedia` → all false; cache keyed so a re-stubbed `matchMedia` gets a fresh store)
- [x] 1.3 `useBreakpoints()` = one `useSyncExternalStore` on it; `useResponsiveColumns` unchanged
- [x] 1.4 `useBreakpoints.test.ts`: existing cases pass; same object across renders and consumers, `matchMedia` called once per query for N consumers, live change re-renders with a new object, listeners removed after the last unsubscribe

## 2. Show Detail hero

- [x] 2.1 `src/pages/showDetail/heroLayout.ts` (`direction`, `posterWidth`) + unit test (xs / md / xl)
- [x] 2.2 `ShowDetailPage` → `useBreakpoints()` + `heroLayout` for the row, the `<img>` and the fallback (fallback 260 at `xl`)
- [x] 2.3 `ShowDetailSkeleton` → `heroLayout`; confirm the skeleton chunk imports no page module (build output)
- [x] 2.4 e2e `skeletons.spec.ts`: Show Detail placeholder poster vs loaded poster box at 1280 and 375px (data held back, `expect.poll` on `boundingBox()`)

## 3. Other callers

- [x] 3.1 `StatsScopeBar`, `CustomizeDrawer`, `QuickSwitcherButton`, `ThemeToggle` → `useBreakpoints()`; grep that only `AppLayout` / `FilterBar` still call `Grid.useBreakpoint`

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 4.2 `Claude_History.md` + `CLAUDE.md` if a rule changed (ShowGrid columns: the store, the remaining antd callers, `heroLayout`), `IDEAS.md` (remove both P1 breakpoint ideas), `CHANGELOG.md`, `features.txt`, version 0.4.89
