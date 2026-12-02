import { test, expect, allowProvokedErrors, content, CSV_GLOB, disableFilePicker, row, showCards, showLinkNamed, type Page } from './fixtures'
import { csv } from '../src/utils/parseSeriesCsv.fixture'

// Open your own CSV (Data panel picker / window drop), remembered across reloads, back to the site's
// data. The site's CSV is the fixture's TEST_CSV (6 shows) unless a test routes its own.

const MINE = csv(
  row({ id: 501, name: 'Local One', poster: '' }),
  row({ id: 502, name: 'Local Two', poster: '' }),
  row({ id: 503, name: 'Local Three', poster: '' }),
)
// These tests drive the hidden <input type=file> (Playwright's file chooser). Chromium also has the
// File System Access picker, which the app prefers — removed here; the follow tests stub it instead.
test.beforeEach(({ page }) => disableFilePicker(page))

const csvFile = (text: string, name = 'mine.csv') => ({ name, mimeType: 'text/csv', buffer: Buffer.from(text) })

async function openViaPanel(page: Page, file: ReturnType<typeof csvFile>) {
  await page.locator('#data-source').click()
  const chooser = page.waitForEvent('filechooser')
  await page.locator('#data-source-open').click()
  await (await chooser).setFiles(file)
}

test('a picked file replaces the shows in place, is named in the panel and survives a reload', async ({ page }) => {
  let siteRequests = 0
  page.on('request', r => { if (r.url().endsWith('/tv_series.csv')) siteRequests++ })
  await page.goto('/shows?sort=name')
  await expect(showCards(page)).toHaveCount(6)

  await openViaPanel(page, csvFile(MINE))
  await expect(showCards(page)).toHaveCount(3)
  await expect(showLinkNamed(page, 'Local Two')).toBeVisible()
  await expect(page).toHaveURL(/\/shows\?sort=name$/)
  await expect(page.getByText('Loaded mine.csv · 3 shows')).toBeVisible()
  await expect(page.locator('#data-source')).toHaveAttribute('aria-label', 'Data: local file in use')

  // Refresh data has nothing to refresh
  await expect(page.locator('#refresh-data')).toBeDisabled()

  // Remembered: the reload shows the file without asking the site
  const before = siteRequests
  await page.reload()
  await expect(showCards(page)).toHaveCount(3)
  expect(siteRequests).toBe(before)
  await page.locator('#data-source').click()
  await expect(page.locator('#data-source-current')).toContainText('mine.csv')
  await expect(page.locator('#data-source-open')).toHaveText('Open again')

  // Back to the site's data, also after a reload
  await page.locator('#data-source-site').click()
  await expect(showCards(page)).toHaveCount(6)
  await page.reload()
  await expect(showCards(page)).toHaveCount(6)
  await expect(page.locator('#data-source')).toHaveAttribute('aria-label', 'Data')
})

test('dropping a CSV on the window opens it; the drop target shows during the drag', async ({ page }) => {
  await page.goto('/shows')
  await expect(showCards(page)).toHaveCount(6)
  const dt = await page.evaluateHandle(text => {
    const transfer = new DataTransfer()
    transfer.items.add(new File([text], 'dropped.csv', { type: 'text/csv' }))
    return transfer
  }, MINE)
  await page.dispatchEvent('body', 'dragenter', { dataTransfer: dt })
  await expect(page.locator('#file-drop-overlay')).toBeVisible()
  await page.dispatchEvent('body', 'drop', { dataTransfer: dt })
  await expect(page.locator('#file-drop-overlay')).toHaveCount(0)
  await expect(showCards(page)).toHaveCount(3)
})

test('an unusable file keeps the current shows and says why', async ({ page }) => {
  // Sending the 21 MB file through Playwright takes most of the default 30s
  test.slow()
  await page.goto('/shows')
  await expect(showCards(page)).toHaveCount(6)
  await openViaPanel(page, csvFile('ID,Title\n1,Show A\n', 'broken.csv'))
  await expect(page.getByText(/Couldn't use broken\.csv: .*missing required columns/)).toBeVisible()
  await expect(showCards(page)).toHaveCount(6)

  await openViaPanel(page, { name: 'huge.csv', mimeType: 'text/csv', buffer: Buffer.alloc(21 * 1024 * 1024, 'a') })
  await expect(page.getByText("Couldn't use huge.csv: it is larger than 20 MB")).toBeVisible()
  await expect(showCards(page)).toHaveCount(6)
})

test.describe('no site CSV', () => {
  test.use({ allowConsoleErrors: allowProvokedErrors('Failed to load resource|404') })

  test('the not-found error offers a local file', async ({ page }) => {
    await page.route(CSV_GLOB, r => r.fulfill({ status: 404, body: '' }))
    await page.goto('/shows')
    await expect(content(page)).toContainText('Data file not found')
    const chooser = page.waitForEvent('filechooser')
    await page.locator('#error-open-file').click()
    await (await chooser).setFiles(csvFile(MINE))
    await expect(showCards(page)).toHaveCount(3)
  })
})

test('?data=demo on the dev server shows the demo set for that visit only', async ({ page }) => {
  await page.goto('/shows?data=demo')
  await expect(showLinkNamed(page, 'Harbor Lights')).toBeVisible()
  await expect(page.locator('#refresh-data')).toBeDisabled()
  await page.goto('/shows')
  await expect(showCards(page)).toHaveCount(6)
  await expect(showLinkNamed(page, 'Harbor Lights')).toHaveCount(0)
})
