import { test, expect, allowProvokedErrors, content, CSV_GLOB, row, showCards, showLinkNamed, sidebarItem } from './fixtures'
import { csv } from '../src/utils/parseSeriesCsv.fixture'

// App shell controls: header Refresh data, sidebar logo and collapsed labels.
// (Theme previews: theme.spec.ts; bottom-nav tap-to-top: mobile-nav.spec.ts.)

test.describe('Refresh data', () => {
  // The provoked failed refresh request
  test.use({ allowConsoleErrors: allowProvokedErrors('Failed to load resource|500') })

  test('new rows appear in place: URL kept, no skeleton; the tooltip says how old the data is', async ({ page }) => {
    let body = csv(row({ id: 1, name: 'Alpha', poster: '' }), row({ id: 2, name: 'Beta', poster: '' }))
    await page.route(CSV_GLOB, r => r.fulfill({ status: 200, contentType: 'text/csv', body }))
    await page.goto('/shows?sort=name')
    await expect(showCards(page)).toHaveCount(2)

    const refresh = page.locator('#refresh-data')
    await refresh.hover()
    await expect(page.getByRole('tooltip')).toContainText('Loaded just now')

    body = csv(row({ id: 1, name: 'Alpha', poster: '' }), row({ id: 2, name: 'Beta', poster: '' }), row({ id: 3, name: 'Gamma', poster: '' }))
    await refresh.click()
    await expect(showLinkNamed(page, 'Gamma')).toBeVisible()
    await expect(page).toHaveURL(/\/shows\?sort=name$/)
    await expect(content(page).locator('.page-skeleton')).toHaveCount(0)
  })

  test('a failed refresh keeps the data and says so', async ({ page }) => {
    let fail = false
    await page.route(CSV_GLOB, r => (fail ? r.fulfill({ status: 500, body: 'boom' }) : r.fallback()))
    await page.goto('/shows')
    await expect(showCards(page)).toHaveCount(6)
    fail = true
    await page.locator('#refresh-data').click()
    await expect(page.getByText("Couldn't refresh the data")).toBeVisible()
    await expect(showCards(page)).toHaveCount(6)
    await expect(content(page).locator('.ant-alert-error')).toHaveCount(0)
  })
})

test.describe('sidebar', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('the logo is an image (svg), not an emoji', async ({ page }) => {
    await page.goto('/')
    const logo = page.locator('.ant-layout-sider').getByRole('img', { name: 'TV Dashboard' })
    await expect(logo.locator('svg')).toHaveCount(1)
    await expect(page.locator('.ant-layout-sider')).not.toContainText('📺')
  })

  test('collapsed: an item shows its label on keyboard focus', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Collapse sidebar' }).click()
    await sidebarItem(page, 'Statistics').focus()
    await expect(page.getByRole('tooltip')).toHaveText('Statistics')
  })
})
