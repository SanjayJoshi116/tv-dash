import type { Locator } from '@playwright/test'
import {
  test,
  expect,
  content,
  saveTheme,
  showLinkNamed,
  stableList,
  withThemeParam,
} from './fixtures'
import { contrast } from '../src/utils/contrast.fixture'

async function badgeContrast(badge: Locator): Promise<number> {
  const { color, bg } = await badge.evaluate((el) => {
    const s = getComputedStyle(el)
    return { color: s.color, bg: s.backgroundColor }
  })
  expect(bg, 'badge has an opaque fill').not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/)
  return contrast(color, bg)
}

// The rating badge: the filled <span> holding the rating number
const ratingBadge = (scope: Locator, rating: string): Locator =>
  scope.locator('span[style*="background"]').filter({ hasText: rating }).first()

for (const themeName of ['Default Light', 'Default Dark']) {
  test.describe(themeName, () => {
    test.beforeEach(async ({ page }) => saveTheme(page, themeName))

    test('show card rating badges: text ≥ 4.5:1 vs fill', async ({ page }) => {
      await page.goto('/shows')
      // Alpha 8.5 / Huge 9.1 → success, Fraction 7.0 / Newbie 6.0 → warning
      for (const [name, rating] of [
        ['Alpha', '8.5'],
        ['Fraction', '7.0'],
        ['Newbie', '6.0'],
        ['Huge', '9.1'],
      ] as const) {
        const badge = ratingBadge(showLinkNamed(page, name), rating)
        await expect(badge).toBeVisible()
        expect(await badgeContrast(badge), `${name} ${rating}`).toBeGreaterThanOrEqual(4.5)
      }
    })

    test('table rating badges: text ≥ 4.5:1 vs fill', async ({ page }) => {
      await page.goto('/shows')
      await page.locator('#shows-view').getByText('Table').click()
      const table = page.locator('#shows-table')
      for (const [name, rating] of [
        ['Alpha', '8.5'],
        ['Fraction', '7.0'],
        ['Newbie', '6.0'],
        ['Huge', '9.1'],
      ] as const) {
        const row = table.locator('tbody tr', {
          has: page.getByRole('link', { name, exact: true }),
        })
        const badge = ratingBadge(row, rating)
        await expect(badge).toBeVisible()
        expect(await badgeContrast(badge), `${name} ${rating}`).toBeGreaterThanOrEqual(4.5)
      }
    })

    test('Show Detail rating badge: text ≥ 4.5:1 vs fill', async ({ page }) => {
      await page.goto('/shows/3')
      const badge = ratingBadge(content(page), '7.0')
      await expect(badge).toBeVisible()
      expect(await badgeContrast(badge)).toBeGreaterThanOrEqual(4.5)
    })
  })
}

// Status colors shift per theme to reach 3:1 on the page and card surfaces (statusColor). The demo
// library has Returning Series shows (TEST_CSV has none); Default Light is where green failed (2.08)
test('Default Light: every Status Breakdown slice ≥ 3:1 vs the card and the page', async ({
  page,
}) => {
  await page.goto(withThemeParam('/stats?data=demo', 'Default Light'))
  const card = content(page).locator('.ant-card', {
    has: page.locator('.ant-card-head-title', { hasText: /^Status Breakdown$/ }),
  })
  const sectors = card.locator('.recharts-pie-sector path')
  await expect(sectors.first()).toBeVisible()
  // A sector has no computed fill for a moment while the chart mounts (seen once under load)
  let fills: string[] = []
  await expect
    .poll(async () => {
      fills = await stableList(sectors, (els) => els.map((el) => getComputedStyle(el).fill))
      return fills.every((fill) => fill.startsWith('rgb'))
    })
    .toBe(true)
  const cardBg = await card.evaluate((el) => getComputedStyle(el).backgroundColor)
  const pageBg = await content(page).evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(fills.length).toBeGreaterThan(1)
  for (const fill of fills) {
    expect(contrast(fill, cardBg), `${fill} vs card ${cardBg}`).toBeGreaterThanOrEqual(3)
    expect(contrast(fill, pageBg), `${fill} vs page ${pageBg}`).toBeGreaterThanOrEqual(3)
  }
})
