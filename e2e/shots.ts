import {
  expect,
  content,
  header,
  seedSettings,
  showCards,
  stableList,
  withThemeParam,
  type Page,
} from './fixtures'
import { SHOTS_BASE } from '../playwright.screenshots.config'

// Shared plumbing for the demo-build image suites: the README screenshots (readme.shots.ts,
// `npm run screenshots`) and the visual regression suite (pages.visual.ts, `npm run e2e:visual`).
// Deterministic: a fixed clock, reduced motion and blocked service workers (the configs), an
// explicit theme per shot (the URL override, never saved), and waits on settled content — never a
// fixed sleep. Not a test file (no *.spec / *.shots / *.visual suffix), so no config runs it.

// The day after the demo library's anchor date (demoLibrary.ts DEMO_TODAY): relative dates stay put
const NOW = new Date('2026-12-01T12:00:00Z')

export const DESKTOP = { width: 1440, height: 900 }
export const PHONE = { width: 390, height: 844 }

export interface Shot {
  name: string
  path: string
  viewport: { width: number; height: number }
  theme: string
  // Saved settings seeded before the visit (e.g. the Shows table view, which isn't in the URL)
  settings?: Record<string, unknown>
  // Header title to wait for first (desktop only: phones have no header title)
  title?: string
  // Resolves once the page's content has settled
  settled: (page: Page) => Promise<void>
}

// Every chart drawn and no longer resizing
export const chartsSettled = async (page: Page) => {
  await expect(page.locator('.recharts-surface').first()).toBeVisible()
  await stableList(page.locator('.recharts-surface'), (els) =>
    els.map((el) => Math.round(el.getBoundingClientRect().width))
  )
}

// Every show link (Highlights, Continue Watching, grid cards, table rows …) rendered and no longer
// changing — the Dashboard's first screen has no chart
const showLinksSettled = async (page: Page) => {
  await stableList(showCards(page), (els) => els.map((el) => el.getAttribute('aria-label')))
}

// Phones have no header title, so the content decides
export const dashboardSettled = async (page: Page) => {
  await expect(page.getByText('Highlights')).toBeVisible()
  await showLinksSettled(page)
}

export const showsSettled = async (page: Page) => {
  await expect(showCards(page).first()).toBeVisible()
  await showLinksSettled(page)
}

// The overview, not the title: the header shows the name while the page is still a skeleton
export const showDetailSettled = async (page: Page) => {
  await expect(content(page).getByText('A synthetic show for the demo dataset.')).toBeVisible()
}

// Fixed clock, viewport, optional settings seed, the themed URL, header title (if any), settled
// content, loaded fonts
export async function openShot(page: Page, shot: Shot): Promise<void> {
  await page.clock.setFixedTime(NOW)
  await page.setViewportSize(shot.viewport)
  if (shot.settings) await seedSettings(page, shot.settings)
  await page.goto(withThemeParam(`${SHOTS_BASE}${shot.path}`, shot.theme))
  if (shot.title) await expect(header(page, shot.title)).toBeVisible()
  await shot.settled(page)
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
}
