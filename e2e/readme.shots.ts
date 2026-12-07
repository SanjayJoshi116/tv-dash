import { test, expect, content, header, showCards, stableList, type Page } from './fixtures'
import { SHOTS_BASE } from '../playwright.screenshots.config'

// `npm run screenshots` (playwright.screenshots.config.ts, v0.4.225): the six README images, taken
// from the demo build. Deterministic: a fixed clock, reduced motion and blocked service workers (the
// config), an explicit theme per shot (the URL override, never saved), and waits on settled content
// — never a fixed sleep. A `*.shots.ts` name, so `npm run e2e` never runs it.
// The day after the demo library's anchor date (demoLibrary.ts DEMO_TODAY): relative dates stay put
const NOW = new Date('2026-12-01T12:00:00Z')

// The real demo tv_series.csv, not the e2e TEST_CSV
test.use({ csv: null })

interface Shot {
  name: string
  path: string
  viewport: { width: number; height: number }
  theme: string
  // Resolves once the page's content has settled
  settled: (page: Page) => Promise<void>
}

const DESKTOP = { width: 1440, height: 900 }

// Every chart drawn and no longer resizing
const chartsSettled = async (page: Page) => {
  await stableList(page.locator('.recharts-surface'), (els) =>
    els.map((el) => Math.round(el.getBoundingClientRect().width))
  )
}

// Every show link (Highlights, Continue Watching, …) rendered and no longer changing — the
// Dashboard's first screen has no chart
const showLinksSettled = async (page: Page) => {
  await stableList(showCards(page), (els) => els.map((el) => el.getAttribute('aria-label')))
}

const dashboardSettled = async (page: Page) => {
  await expect(header(page, 'Dashboard')).toBeVisible()
  await expect(page.getByText('Highlights')).toBeVisible()
  await showLinksSettled(page)
}

// The shot table (a later *.visual.ts can iterate it with toHaveScreenshot)
const SHOTS: readonly Shot[] = [
  {
    name: 'dashboard',
    path: '',
    viewport: DESKTOP,
    theme: 'Default Dark',
    settled: dashboardSettled,
  },
  {
    name: 'shows',
    path: 'shows',
    viewport: DESKTOP,
    theme: 'Default Dark',
    settled: async (page) => {
      await expect(header(page, 'Shows')).toBeVisible()
      await showLinksSettled(page)
    },
  },
  {
    name: 'show-detail',
    // Harbor Lights, the first demo anchor (TV ID 101)
    path: 'shows/101',
    viewport: DESKTOP,
    theme: 'Default Dark',
    settled: async (page) => {
      // The overview, not the title: the header shows the name while the page is still a skeleton
      await expect(content(page).getByText('A synthetic show for the demo dataset.')).toBeVisible()
    },
  },
  {
    name: 'statistics',
    path: 'stats',
    viewport: DESKTOP,
    theme: 'Default Dark',
    settled: async (page) => {
      await expect(header(page, 'Statistics')).toBeVisible()
      await chartsSettled(page)
    },
  },
  {
    name: 'theme-light',
    path: '',
    viewport: DESKTOP,
    theme: 'Default Light',
    settled: dashboardSettled,
  },
  {
    name: 'mobile',
    path: '',
    viewport: { width: 390, height: 844 },
    theme: 'Default Dark',
    settled: async (page) => {
      await expect(page.getByText('Highlights')).toBeVisible()
      await showLinksSettled(page)
    },
  },
]

for (const shot of SHOTS) {
  test(`README screenshot: ${shot.name}`, async ({ page }) => {
    await page.clock.setFixedTime(NOW)
    await page.setViewportSize(shot.viewport)
    await page.goto(`${SHOTS_BASE}${shot.path}?theme=${encodeURIComponent(shot.theme)}`)
    await shot.settled(page)
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    await page.screenshot({ path: `docs/screenshots/${shot.name}.png`, fullPage: false })
  })
}
