## Why

Nothing catches a visual regression: the contrast tests check colors, not layout, and the React 19 / Recharts 3 upgrade parity was checked by hand. Since 0.4.223–0.4.225 the demo library is clean and seeded and the README screenshots are deterministic (two runs pixel-identical), so the same setup can compare every page against approved images.

## What Changes

- `npm run e2e:visual` (opt-in, local; not in CI at first): Playwright `toHaveScreenshot()` over the demo build — Dashboard, Shows grid, Shows table, Show Detail, and the four Statistics tabs, at a desktop (1440 × 900) and a phone (390 × 844) viewport, in Default Dark and Default Light (32 images)
- Baselines committed under `e2e/__visual__/`, named per platform (fonts differ by OS); `npm run e2e:visual -- --update-snapshots` approves a deliberate change
- The shot plumbing from `e2e/readme.shots.ts` (fixed clock, settled waits, theme per shot) moves into a shared module both suites use; the README shots are unchanged
- No component gallery (a dev route with every component in every state is a big page to keep up; the real pages over the demo cover the look)

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

_None._ Tooling only (`skip_specs: true`): no app behavior changes.

## Impact

- New `playwright.visual.config.ts`, `e2e/pages.visual.ts`, shared `e2e/shots.ts`; `e2e/readme.shots.ts` imports from it
- `package.json` script `e2e:visual` (lock-file command after the change)
- ~32 committed PNG baselines (Windows first; another OS generates its own with `--update-snapshots`)
- Should land after `poster-initials-fallback` and `filter-option-counts` so the first baselines already show them
