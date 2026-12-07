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

// `tabs`: the first screen is the same for every tab (stat tiles + Insights fill it), so the shot
// is taken with the tab bar scrolled to the top of the content
type PageShot = Pick<Shot, 'name' | 'path' | 'settings' | 'settled'> & { tabs?: boolean }

const PAGES: readonly PageShot[] = [
  { name: 'dashboard', path: '', settled: dashboardSettled },
  { name: 'shows', path: 'shows', settled: showsSettled },
  // The Grid / Table view is a saved setting, not part of the URL
  { name: 'shows-table', path: 'shows', settings: { showsView: 'table' }, settled: showsSettled },
  // Harbor Lights, the first demo anchor (TV ID 101)
  { name: 'show-detail', path: 'shows/101', settled: showDetailSettled },
  { name: 'stats-overview', path: 'stats', settled: chartsSettled, tabs: true },
  { name: 'stats-watchtime', path: 'stats?tab=watchtime', settled: chartsSettled, tabs: true },
  { name: 'stats-ratings', path: 'stats?tab=ratings', settled: chartsSettled, tabs: true },
  { name: 'stats-people', path: 'stats?tab=people', settled: chartsSettled, tabs: true },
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
        if (page.tabs) {
          await tab
            .locator('.ant-tabs-nav')
            .first()
            .evaluate((el) => el.scrollIntoView({ block: 'start' }))
          // Charts further down may only now be drawn
          await page.settled(tab)
        }
        await expect(tab).toHaveScreenshot(`${name}.png`)
      })
    }
  }
}
