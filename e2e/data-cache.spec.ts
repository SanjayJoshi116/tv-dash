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
  testLibrary,
  type Page,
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

test('the check after the saved copy names what is new since the last visit', async ({ page }) => {
  let body = TWO
  await page.route(CSV_GLOB, (r) => r.fulfill({ status: 200, contentType: 'text/csv', body }))
  await page.goto('/shows?sort=name')
  await expect(showCards(page)).toHaveCount(2)
  await expect(page.locator('#since-visit-notice')).toHaveCount(0)

  body = THREE
  await page.reload()
  const notice = page.locator('#since-visit-notice')
  await expect(notice).toContainText('New since your last visit: 1 show added')
  await expect(notice.getByRole('link', { name: /^Gamma: new since/ })).toBeVisible()
  // Its card is marked for the visit
  await expect(showLinkNamed(page, 'Gamma').locator('.show-card-since-visit')).toHaveText('New')
  await notice.getByRole('button', { name: /close/i }).click()
  await expect(notice).toHaveCount(0)
})

test('Refresh says what changed', async ({ page }) => {
  let body = TWO
  await page.route(CSV_GLOB, (r) => r.fulfill({ status: 200, contentType: 'text/csv', body }))
  await page.goto('/shows')
  await expect(showCards(page)).toHaveCount(2)
  body = THREE
  await page.locator('#refresh-data').click()
  await expect(page.getByText('Refreshed · 1 show added')).toBeVisible()
  await page.locator('#refresh-data').click()
  await expect(page.getByText('Refreshed · No changes')).toBeVisible()
})

test('a refresh in one tab reaches another through the saved copy, without its own download', async ({
  page,
  newTab,
}) => {
  test.slow()
  let body = TWO
  const serve = (tab: Page) =>
    tab.route(CSV_GLOB, (r) => r.fulfill({ status: 200, contentType: 'text/csv', body }))
  await serve(page)
  await page.goto('/shows')
  await expect(showCards(page)).toHaveCount(2)
  const other = await newTab()
  await serve(other)
  let otherRequests = 0
  other.on('request', (r) => {
    if (r.url().endsWith('/tv_series.csv')) otherRequests++
  })
  await other.goto('/shows')
  await expect(showCards(other)).toHaveCount(2)
  // Its check of the saved copy it started from
  await expect.poll(() => otherRequests).toBe(1)
  body = THREE
  await page.locator('#refresh-data').click()
  await expect(showCards(page)).toHaveCount(3)
  await expect(showCards(other)).toHaveCount(3)
  expect(otherRequests).toBe(1)
})

test.describe('shrink guard', () => {
  test('a refresh that loses most shows asks first; Keep current and Load it both work', async ({
    page,
  }) => {
    let body = testLibrary(20)
    await page.route(CSV_GLOB, (r) => r.fulfill({ status: 200, contentType: 'text/csv', body }))
    await page.goto('/shows?size=all')
    await expect(showCards(page)).toHaveCount(20)

    body = testLibrary(5)
    await page.locator('#refresh-data').click()
    const notice = page.locator('#replace-confirm-notice')
    await expect(notice).toContainText('The new file has 5 shows instead of 20 — load it anyway?')
    await expect(showCards(page)).toHaveCount(20)
    await notice.getByRole('button', { name: 'Keep current' }).click()
    await expect(notice).toHaveCount(0)
    await expect(showCards(page)).toHaveCount(20)

    // A different shrunken text asks again; Load it replaces the data
    body = testLibrary(4)
    await page.locator('#refresh-data').click()
    await expect(notice).toContainText('4 shows instead of 20')
    await notice.getByRole('button', { name: 'Load it' }).click()
    await expect(showCards(page)).toHaveCount(4)
  })
})
