import {
  test,
  expect,
  allowProvokedErrors,
  content,
  CSV_GLOB,
  holdRoute,
  row,
  showCards,
  showLinkNamed,
} from './fixtures'
import { csv } from '../src/utils/parseSeriesCsv.fixture'

// Instant start from the saved copy of the CSV (IndexedDB), revalidated in the background.
// Each test starts in a fresh context, so the first load never has a saved copy.

const TWO = csv(row({ id: 1, name: 'Alpha', poster: '' }), row({ id: 2, name: 'Beta', poster: '' }))
const THREE = csv(
  row({ id: 1, name: 'Alpha', poster: '' }),
  row({ id: 2, name: 'Beta', poster: '' }),
  row({ id: 3, name: 'Gamma', poster: '' })
)

test('a second visit shows the saved data at once, then the newer file', async ({ page }) => {
  let body = TWO
  await page.route(CSV_GLOB, (r) => r.fulfill({ status: 200, contentType: 'text/csv', body }))
  await page.goto('/shows?sort=name')
  await expect(showCards(page)).toHaveCount(2)

  // The CSV request is held: the saved copy renders without the skeleton
  body = THREE
  const release = await holdRoute(page, CSV_GLOB)
  await page.reload()
  await expect(showCards(page)).toHaveCount(2)
  await expect(content(page).locator('.page-skeleton')).toHaveCount(0)
  release()
  await expect(showLinkNamed(page, 'Gamma')).toBeVisible()
  await expect(page).toHaveURL(/\/shows\?sort=name$/)
})

test.describe('failed check', () => {
  test.use({ allowConsoleErrors: allowProvokedErrors('Failed to load resource|500') })

  test('keeps the saved data with an out-of-date notice; Retry clears it', async ({ page }) => {
    let fail = false
    await page.route(CSV_GLOB, (r) =>
      fail
        ? r.fulfill({ status: 500, body: 'boom' })
        : r.fulfill({ status: 200, contentType: 'text/csv', body: TWO })
    )
    await page.goto('/shows')
    await expect(showCards(page)).toHaveCount(2)

    fail = true
    await page.reload()
    const notice = page.locator('#stale-data-notice')
    await expect(notice).toContainText(
      'Showing saved data — it may be out of date (saved just now)'
    )
    await expect(showCards(page)).toHaveCount(2)
    await expect(content(page).locator('.ant-alert-error')).toHaveCount(0)

    fail = false
    await notice.getByRole('button', { name: 'Retry' }).click()
    await expect(notice).toHaveCount(0)
    await expect(showCards(page)).toHaveCount(2)
  })
})

test('?reset deletes the saved copy: that load shows the skeleton', async ({ page }) => {
  await page.route(CSV_GLOB, (r) => r.fulfill({ status: 200, contentType: 'text/csv', body: TWO }))
  await page.goto('/shows')
  await expect(showCards(page)).toHaveCount(2)

  // Without the reset this load would paint the saved copy at once (first test)
  const release = await holdRoute(page, CSV_GLOB)
  await page.goto('/shows?reset')
  await expect(content(page).locator('.page-skeleton')).toBeVisible()
  await expect(showCards(page)).toHaveCount(0)
  release()
  await expect(showCards(page)).toHaveCount(2)
})
