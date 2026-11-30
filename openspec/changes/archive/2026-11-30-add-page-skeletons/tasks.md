## 1. Skeletons

- [x] 1.1 `src/components/skeletons/SkeletonFrame.tsx` (status role, hidden label, `aria-hidden` shapes, `active={!reducedMotion}`)
- [x] 1.2 `DashboardSkeleton`, `ShowsSkeleton` (uses exported `SHOW_GRID_COLUMNS`), `ShowDetailSkeleton`, `StatisticsSkeleton`

## 2. Wiring

- [x] 2.1 `DataGate` `fallback` prop (default `LoadingState`); pages pass their skeleton
- [x] 2.2 Page table / routes: per-page `HydrateFallback`
- [x] 2.3 Check `vite build` chunk sizes before / after — vs v0.4.47 (HEAD, also without 0.4.48–0.4.54): `index` 960 → 1,033 kB (309 → 330 kB gzip), `DataGate` chunk 61 → 9 kB (antd Skeleton / Card / Grid code moved into the main bundle with the skeletons); `index` + `DataGate` (both needed for the first page) 1,021 → 1,043 kB, ~+21 kB for six features; page chunks unchanged apart from their features

## 3. Tests

- [x] 3.1 `DataGate.test.tsx`: custom fallback rendered while loading
- [x] 3.2 e2e (`navigation` / new `skeletons.spec.ts`): CSV held back (`holdRoute`) → each page shows its skeleton (`role=status` "Loading"), Shows placeholder column count = loaded columns at 1280 / 768 / 375; first tile / grid cell position within 8px after load; reduced motion → no shimmer animation (`getAnimations()` empty); first-load page-code hold → skeleton inside layout

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 4.2 `CLAUDE.md` (Loading/error/empty rule; Reduced motion list + skeletons; Tests), `IDEAS.md` (→ Completed), `CHANGELOG.md`, `features.txt`, version bump
