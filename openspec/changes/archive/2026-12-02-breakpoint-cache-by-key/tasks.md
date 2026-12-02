## 1. Cache

- [x] 1.1 `breakpointStore.ts`: `Map` keyed by query set; store reads `window.matchMedia` when it builds its lists; remove the `WeakMap`
- [x] 1.2 `resetBreakpointStores()` (tests only)

## 2. Tests

- [x] 2.1 `stubMatchMedia()` calls the reset
- [x] 2.2 Grep `stubGlobal('matchMedia'` in `src/`: move each to `stubMatchMedia` or add the reset in `beforeEach`
- [x] 2.3 `useBreakpoints.test.ts`: a case that the same queries share one store across calls, and that a reset gives a new one

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`
- [x] 3.2 `Claude_History.md` (Breakpoints), `CLAUDE.md` Tests fixtures line if `stubMatchMedia` is now required, `IDEAS.md` (remove Hooks P3 breakpoint cache), `CHANGELOG.md`, `features.txt`, version 0.4.100
