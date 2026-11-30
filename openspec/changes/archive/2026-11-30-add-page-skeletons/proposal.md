## Why

Every page loads behind the same centered spinner, then the real layout pops in — cards, grids and charts jump into place. Skeletons shaped like each page make the first paint match the final layout, so loading feels faster and nothing shifts. `IDEAS.md` → Pages P3 ("Layout-matching skeletons").

## What Changes

- Each page gets a skeleton shaped like its layout: Dashboard (stat tiles, section cards), Shows (filter card + poster grid with the real column count), Show Detail (poster + title + tiles), Statistics (stat bar + tabs + chart cards), used both while the CSV loads and while the page's code loads on first visit.
- Skeletons are announced to assistive tech as busy ("Loading…") and their shimmer is off under reduced motion.
- `LoadingState` (spinner) stays only where no page shape exists (e.g. the router's generic fallback).

## Capabilities

### New Capabilities
- `loading-skeletons`: per-page loading placeholders, accessibility and reduced-motion behavior, no layout shift.

### Modified Capabilities
<!-- none: navigation-feedback's "the very first page load SHALL still show the loading state" holds — a skeleton is that loading state -->

## Impact

- New `src/components/skeletons/` (`DashboardSkeleton`, `ShowsSkeleton`, `ShowDetailSkeleton`, `StatisticsSkeleton`, shared `SkeletonCard`) — small, in the main bundle because route `HydrateFallback`s render before the page chunk.
- `DataGate` gets a `fallback` prop; `App`'s `ROUTES` / page table gets a per-page `HydrateFallback`.
- `CLAUDE.md` "Loading/error/empty state" rule updated (skeleton per page, `LoadingState` as generic fallback).
- Docs: `CLAUDE.md`, `IDEAS.md`, `CHANGELOG.md`, `features.txt`.
