## Why

`getBreakpointStore` (`src/utils/breakpointStore.ts`) keys its stores by `window.matchMedia` identity in a `WeakMap` only because tests re-stub `matchMedia` between cases. That is test plumbing living in production code. Fifth of six sequential changes from `IDEAS.md` → Hooks; covers P3 "Breakpoint store cache without the `matchMedia` WeakMap".

## What Changes

- One module-level `Map<string, BreakpointStore>` keyed by the query set; the store binds `window.matchMedia` lazily when created.
- A test-only `resetBreakpointStores()` export; `stubMatchMedia()` (`hooks/matchMedia.fixture.ts`) calls it, so every test that stubs through the fixture gets fresh stores.
- Tests that stub `matchMedia` by hand (`useBreakpoints.test.ts`, `FilterBar.test.tsx`, `RefreshDataButton.test.tsx`, `StatCard.test.tsx`, `App.test.tsx`, ...) switch to `stubMatchMedia` or call the reset; `useBreakpoints.test.ts` unit cases may use `createBreakpointStore` directly.
- No user-visible behavior changes (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none — internal refactor -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/breakpointStore.ts`, `src/hooks/matchMedia.fixture.ts`, tests stubbing `matchMedia` (grep `stubGlobal('matchMedia'`).
- Docs: `Claude_History.md` (Breakpoints), `CLAUDE.md` Tests fixtures line if `stubMatchMedia` becomes the rule, `IDEAS.md`, `CHANGELOG.md`, `features.txt`, version 0.4.100.
