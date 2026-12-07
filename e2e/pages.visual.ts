import { test, expect } from './fixtures'
import {
  DESKTOP,
  chartsSettled,
  PHONE,
  dashboardSettled,
  openShot,
  showDetailSettled,
  showsSettled,
  type Shot,
} from './shots'

// `npm run e2e:visual` (playwright.visual.config.ts): every page's first screen (the app scrolls
// #app-content, not the window) at a desktop and a phone viewport, in Default Dark and Default
// Light, against e2e/__visual__/<page>-<viewport>-<theme>-<platform>.png. A deliberate change:
// `npm run e2e:visual -- --update-snapshots`, then review the new images. A `*.visual.ts` name, so
// `npm run e2e` never runs it.

// The real demo tv_series.csv, not the e2e TEST_CSV
test.use({ csv: null })

type PageShot = Pick<Shot, 'name' | 'path' | 'settings' | 'settled'>

const PAGES: readonly PageShot[] = [
  { name: 'dashboard', path: '', settled: dashboardSettled },
  { name: 'shows', path: 'shows', settled: showsSettled },
  // The Grid / Table view is a saved setting, not part of the URL
  { name: 'shows-table', path: 'shows', settings: { showsView: 'table' }, settled: showsSettled },
  // Harbor Lights, the first demo anchor (TV ID 101)
  { name: 'show-detail', path: 'shows/101', settled: showDetailSettled },
  { name: 'stats-overview', path: 'stats', settled: chartsSettled },
  { name: 'stats-watchtime', path: 'stats?tab=watchtime', settled: chartsSettled },
  { name: 'stats-ratings', path: 'stats?tab=ratings', settled: chartsSettled },
  { name: 'stats-people', path: 'stats?tab=people', settled: chartsSettled },
]

const VIEWPORTS = [
  { name: 'desktop', viewport: DESKTOP },
  { name: 'phone', viewport: PHONE },
] as const

const THEMES = [
  { name: 'dark', theme: 'Default Dark' },
  { name: 'light', theme: 'Default Light' },
] as const

for (const page of PAGES) {
  for (const { name: vp, viewport } of VIEWPORTS) {
    for (const { name: th, theme } of THEMES) {
      const name = `${page.name}-${vp}-${th}`
      test(name, async ({ page: tab }) => {
        await openShot(tab, { ...page, name, viewport, theme })
        await expect(tab).toHaveScreenshot(`${name}.png`)
      })
    }
  }
}
