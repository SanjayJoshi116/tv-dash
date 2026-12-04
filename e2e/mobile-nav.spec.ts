import type { Page } from '@playwright/test'
import { test, expect, bottomNav as nav, content, scrollContent, spaNavigate } from './fixtures'

// BottomNav (below lg): hides on scroll-down, reappears on scroll-up / near the top / after navigating.
// /stats is the tallest page with the 5-show TEST_CSV, so it's the one that can scroll.
const MOBILE = { width: 390, height: 844 }
// Hidden = slid below the viewport (translateY(100%)); waits through the CSS transition
const expectShown = (page: Page) => expect(nav(page)).toBeInViewport()
const expectHidden = (page: Page) => expect(nav(page)).not.toBeInViewport()

async function gotoStats(page: Page) {
  await page.goto('/stats')
  await expect(page.locator('.ant-tabs').first()).toBeVisible() // charts rendered → page can scroll
}

test.describe('mobile bottom nav', () => {
  test.use({ viewport: MOBILE })

  test('hides on scroll-down, shows on scroll-up and near the top', async ({ page }) => {
    await gotoStats(page)
    await expectShown(page)
    await scrollContent(page, 400)
    await expectHidden(page)
    await scrollContent(page, 300)
    await expectShown(page)
    await scrollContent(page, 600)
    await expectHidden(page)
    await scrollContent(page, 0)
    await expectShown(page)
  })

  test('reappears and resets scroll after navigating', async ({ page }) => {
    await gotoStats(page)
    await scrollContent(page, 500)
    await expectHidden(page)
    await spaNavigate(page, '/shows')
    await expectShown(page)
    await expect.poll(() => content(page).evaluate((el) => el.scrollTop)).toBe(0)
  })

  test('nav buttons navigate and mark the current page', async ({ page }) => {
    await page.goto('/')
    await nav(page).getByRole('button', { name: 'Shows' }).click()
    await expect(page).toHaveURL(/\/shows$/)
    await expect(nav(page).getByRole('button', { name: 'Shows' })).toHaveAttribute(
      'aria-current',
      'page'
    )
  })

  test('tapping the current (unfiltered) page scrolls to the top: no navigation, no history entry', async ({
    page,
  }) => {
    await page.goto('/shows')
    await expect(content(page)).toContainText('of 6 shows')
    await scrollContent(page, 300)
    await scrollContent(page, 250) // scroll up a little: the bar is shown
    await expectShown(page)
    const entries = await page.evaluate(() => window.history.length)
    await nav(page).getByRole('button', { name: 'Shows' }).click()
    await expect.poll(() => content(page).evaluate((el) => el.scrollTop)).toBe(0)
    await expect(page).toHaveURL(/\/shows$/)
    expect(await page.evaluate(() => window.history.length)).toBe(entries)
  })

  test('on a filtered Shows list, Shows goes to the unfiltered list (like the sidebar)', async ({
    page,
  }) => {
    await page.goto('/shows?genre=Drama')
    await expect(content(page)).toContainText('of 6 shows')
    await nav(page).getByRole('button', { name: 'Shows' }).click()
    await expect(page).toHaveURL(/\/shows$/)
  })
})

test('desktop → mobile while scrolled: bar starts visible', async ({ page }) => {
  await gotoStats(page)
  await expect(nav(page)).toHaveCount(0) // desktop: Sider, no bottom nav
  await scrollContent(page, 600)
  await page.setViewportSize(MOBILE)
  await expect(nav(page)).toHaveCount(1)
  await expectShown(page)
  // Deliberate fixed wait: outlast BottomNav's 800ms scroll-anchoring ignore window, then check
  // the reflow's scroll events didn't hide the bar (there's no event to wait on for "nothing happened")
  await page.waitForTimeout(1000)
  await expectShown(page)
})

test('the desktop sidebar stays collapsed across desktop → mobile → desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Collapse sidebar' }).click()
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible()
  const railWidth = await page
    .locator('.ant-layout-sider')
    .evaluate((el) => el.getBoundingClientRect().width)

  await page.setViewportSize(MOBILE)
  await expect(nav(page)).toHaveCount(1)
  await page.setViewportSize({ width: 1280, height: 900 })
  await expect(nav(page)).toHaveCount(0)

  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible()
  await expect
    .poll(() =>
      page.locator('.ant-layout-sider').evaluate((el) => el.getBoundingClientRect().width)
    )
    .toBe(railWidth)
})
