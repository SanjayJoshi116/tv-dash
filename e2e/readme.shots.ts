import { test } from './fixtures'
import {
  DESKTOP,
  PHONE,
  chartsSettled,
  dashboardSettled,
  openShot,
  showDetailSettled,
  showsSettled,
  type Shot,
} from './shots'

// `npm run screenshots` (playwright.screenshots.config.ts, v0.4.225): the six README images, taken
// from the demo build. The clock, waits and visit live in shots.ts (shared with pages.visual.ts).
// A `*.shots.ts` name, so `npm run e2e` never runs it.

// The real demo tv_series.csv, not the e2e TEST_CSV
test.use({ csv: null })

const SHOTS: readonly Shot[] = [
  {
    name: 'dashboard',
    path: '',
    viewport: DESKTOP,
    theme: 'Default Dark',
    title: 'Dashboard',
    settled: dashboardSettled,
  },
  {
    name: 'shows',
    path: 'shows',
    viewport: DESKTOP,
    theme: 'Default Dark',
    title: 'Shows',
    settled: showsSettled,
  },
  {
    name: 'show-detail',
    // Harbor Lights, the first demo anchor (TV ID 101)
    path: 'shows/101',
    viewport: DESKTOP,
    theme: 'Default Dark',
    settled: showDetailSettled,
  },
  {
    name: 'statistics',
    path: 'stats',
    viewport: DESKTOP,
    theme: 'Default Dark',
    title: 'Statistics',
    settled: chartsSettled,
  },
  {
    name: 'theme-light',
    path: '',
    viewport: DESKTOP,
    theme: 'Default Light',
    title: 'Dashboard',
    settled: dashboardSettled,
  },
  {
    name: 'mobile',
    path: '',
    viewport: PHONE,
    theme: 'Default Dark',
    settled: dashboardSettled,
  },
]

for (const shot of SHOTS) {
  test(`README screenshot: ${shot.name}`, async ({ page }) => {
    await openShot(page, shot)
    await page.screenshot({ path: `docs/screenshots/${shot.name}.png`, fullPage: false })
  })
}
