import { defineConfig } from '@playwright/test'
import shots from './playwright.screenshots.config'

// `npm run e2e:visual` (opt-in, local; not in CI yet): every page's first screen over the demo
// build compared with committed baselines (e2e/pages.visual.ts). Same build, port and browser
// settings as `npm run screenshots` (so the two can't run at once: the strict port says so).
// Baselines are per platform (fonts render differently by OS): another OS generates its own set
// with `npm run e2e:visual -- --update-snapshots`, which also approves a deliberate change.
export default defineConfig({
  ...shots,
  testMatch: '*.visual.ts',
  snapshotPathTemplate: 'e2e/__visual__/{arg}-{platform}{ext}',
  // Zero tolerance: the README shots proved pixel-identical across runs. A noisy page gets a
  // better wait first, then (with a comment) a per-test maxDiffPixelRatio
  expect: {
    ...shots.expect,
    toHaveScreenshot: { maxDiffPixels: 0, animations: 'disabled', caret: 'hide' },
  },
})
