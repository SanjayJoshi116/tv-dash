import type { Locator, Page } from '@playwright/test'
import {
  test,
  expect,
  bottomNav,
  content,
  countViewTransitions,
  quickSwitcherInput,
  scrollContent,
  showCards,
  viewTransitions,
} from './fixtures'

const legends = (page: Page) => content(page).locator('.recharts-legend-wrapper')
const opacityNow = (loc: Locator) => loc.evaluate((el) => getComputedStyle(el).opacity)
const navTransition = (page: Page) =>
  bottomNav(page).evaluate((el) => getComputedStyle(el).transitionDuration)
const MOBILE = { width: 390, height: 844 }

// Samples every legend's opacity on every animation frame from page start and keeps the lowest
// value seen — a single read from the test races the fade (it may already be over, or not yet
// started). `__legendMin` is reset by `resetLegendMin` (e.g. before switching tabs back).
async function sampleLegendOpacity(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __legendMin: number }
    w.__legendMin = Infinity
    const tick = () => {
      for (const el of document.querySelectorAll('.recharts-legend-wrapper')) {
        w.__legendMin = Math.min(w.__legendMin, Number(getComputedStyle(el).opacity))
      }
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}
const legendMin = (page: Page) =>
  page.evaluate(() => (window as unknown as { __legendMin: number }).__legendMin)
const resetLegendMin = (page: Page) =>
  page.evaluate(() => {
    ;(window as unknown as { __legendMin: number }).__legendMin = Infinity
  })

async function openOverviewPies(page: Page) {
  await sampleLegendOpacity(page)
  await page.goto('/stats')
  await expect(legends(page)).toHaveCount(2) // Top Genres + Status Breakdown
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('pie legends are visible immediately, also after switching tabs back', async ({ page }) => {
    await openOverviewPies(page)
    await page.waitForTimeout(2000) // longer than the pie animation + fade would take
    expect(await legendMin(page)).toBe(1) // never hidden, not even for a frame

    await page.getByRole('tab', { name: 'Ratings' }).click()
    await expect(legends(page)).toHaveCount(0) // Overview pane unmounted (destroyOnHidden)
    await resetLegendMin(page)
    await page.getByRole('tab', { name: 'Overview' }).click()
    await expect(legends(page)).toHaveCount(2)
    await page.waitForTimeout(2000)
    expect(await legendMin(page)).toBe(1)
  })

  test.describe('mobile', () => {
    test.use({ viewport: MOBILE })

    test('bottom nav has no slide transition but still hides / shows on scroll', async ({
      page,
    }) => {
      await page.goto('/stats')
      await expect(page.locator('.ant-tabs').first()).toBeVisible()
      expect(await navTransition(page)).toBe('0s')
      await expect(bottomNav(page)).toBeInViewport()
      await scrollContent(page, 400)
      await expect(bottomNav(page)).not.toBeInViewport()
      await scrollContent(page, 300)
      await expect(bottomNav(page)).toBeInViewport()
    })
  })
})

test.describe('no reduced-motion preference', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('pie legends still fade in after the slice animation', async ({ page }) => {
    await openOverviewPies(page)
    for (const l of await legends(page).all()) await expect.poll(() => opacityNow(l)).toBe('1')
    expect(await legendMin(page)).toBe(0) // was hidden while the pie animated
  })

  test('bottom nav keeps its slide transition', async ({ page }) => {
    await page.setViewportSize(MOBILE)
    await page.goto('/stats')
    expect(await navTransition(page)).toBe('0.25s')
  })
})

// page-transitions (0.4.216)
async function openFirstShow(page: Page) {
  await page.goto('/shows')
  await expect(showCards(page).first()).toBeVisible()
  await showCards(page).first().dispatchEvent('click')
  await expect(page).toHaveURL(/\/shows\/\d+$/)
}

test.describe('page transitions', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('a card click starts one, Back replays it; a filter change on the same page starts none', async ({
    page,
  }) => {
    await countViewTransitions(page)
    await openFirstShow(page)
    await expect.poll(() => viewTransitions(page)).toBe(1)
    // React Router replays an animated navigation in reverse on Back
    await page.goBack()
    await expect.poll(() => viewTransitions(page)).toBe(2)
    // Typing during it would interrupt it (an AbortError in the console): let it end first
    await page.waitForFunction(() => document.getAnimations().length === 0)
    await expect(page.locator('#shows-search')).toBeVisible()
    await page.locator('#shows-search').fill('a')
    await expect(page).toHaveURL(/\/shows\?q=a$/)
    expect(await viewTransitions(page)).toBe(2)
  })

  test('a StatCard click and a table name click each start one', async ({ page }) => {
    await countViewTransitions(page)
    await page.goto('/')
    const statLink = content(page).locator('a[aria-label^="Shows Watched:"]')
    await expect(statLink).toBeVisible()
    await statLink.click()
    await expect(page).toHaveURL(/\/shows$/)
    await expect.poll(() => viewTransitions(page)).toBe(1)
    await page.waitForFunction(() => document.getAnimations().length === 0)

    await page.locator('#shows-view').getByText('Table').click()
    const nameLink = page.locator('#shows-table tbody a').first()
    await expect(nameLink).toBeVisible()
    await nameLink.click()
    await expect(page).toHaveURL(/\/shows\/\d+$/)
    await expect.poll(() => viewTransitions(page)).toBe(2)
  })

  test('a quick-switcher Statistics group click on /stats starts none', async ({ page }) => {
    await countViewTransitions(page)
    await page.goto('/stats')
    await expect(content(page).locator('.recharts-wrapper').first()).toBeVisible()
    await page.keyboard.press('ControlOrMeta+k')
    await expect(quickSwitcherInput(page)).toBeFocused()
    await quickSwitcherInput(page).fill('ratings')
    const row = page
      .getByRole('listbox', { name: 'Results' })
      .getByRole('option', { name: 'Statistics › Ratings' })
    await row.click()
    await expect(page).toHaveURL(/\/stats\?tab=ratings$/)
    await expect(quickSwitcherInput(page)).toHaveCount(0)
    expect(await viewTransitions(page)).toBe(0)
  })
})

test.describe('page transitions under reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('a card click starts none', async ({ page }) => {
    await countViewTransitions(page)
    await openFirstShow(page)
    expect(await viewTransitions(page)).toBe(0)
  })
})
