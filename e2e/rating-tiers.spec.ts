import type { Page } from '@playwright/test'
import { test, expect, rgb, row, showLinkNamed, storedSettings } from './fixtures'
import { csv } from '../src/utils/parseSeriesCsv.fixture'
import { THEMES } from '../src/themes'

// Relative rating colors: the Customize popover's "Rating colors" switch recolors badges by the
// library's own cutoffs. 20 rated shows (the minimum), 7.0 … 8.9: p75 = 8.4, p10 = 7.1 — so
// "Show 13" (8.2) is good with the fixed 8 / 6 cutoffs and medium relative to the library.
// System theme + dark scheme = Default Dark (saveTheme would overwrite the saved ratingTiers on reload)
test.use({
  colorScheme: 'dark',
  csv: csv(
    ...Array.from({ length: 20 }, (_, i) =>
      row({ id: i + 1, name: `Show ${i + 1}`, rating: String((70 + i) / 10) })
    )
  ),
})

const tiers = THEMES['Default Dark'].tiers
const badgeBg = (page: Page, name: string, rating: string) =>
  showLinkNamed(page, name)
    .locator('.show-card-rating')
    .getByText(rating)
    .evaluate((el) => getComputedStyle(el).backgroundColor)
const ratingTiers = (page: Page) => page.locator('#rating-tiers')

test('switching to relative recolors a badge by the library cutoffs, and is remembered', async ({
  page,
}) => {
  await page.goto('/shows')
  await expect.poll(() => badgeBg(page, 'Show 13', '8.2')).toBe(rgb(tiers.success.fill))

  await page.locator('#theme-customize').click()
  await expect(page.locator('#rating-tiers-help')).toHaveText('Good ≥ 8.0 · poor < 6.0')
  await ratingTiers(page).getByText('Relative to my library').click()
  await expect(page.locator('#rating-tiers-help')).toHaveText('Good ≥ 8.4 · poor < 7.1')
  await expect.poll(() => badgeBg(page, 'Show 13', '8.2')).toBe(rgb(tiers.warning.fill))
  await expect.poll(() => badgeBg(page, 'Show 15', '8.4')).toBe(rgb(tiers.success.fill))
  expect(await storedSettings(page)).toMatchObject({ ratingTiers: 'relative' })

  await page.reload()
  await expect.poll(() => badgeBg(page, 'Show 13', '8.2')).toBe(rgb(tiers.warning.fill))
})

test('filters do not move the cutoffs', async ({ page }) => {
  await page.goto('/shows')
  await page.locator('#theme-customize').click()
  await ratingTiers(page).getByText('Relative to my library').click()
  await page.goto('/shows?rating=8-10')
  await expect.poll(() => badgeBg(page, 'Show 13', '8.2')).toBe(rgb(tiers.warning.fill))
})
