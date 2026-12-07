import {
  test,
  expect,
  allowProvokedErrors,
  content,
  CSV_GLOB,
  TEST_CSV,
  NOT_A_LIBRARY_CSV,
  disableFilePicker,
  row,
  showCards,
  showLinkNamed,
  type Page,
  recordOnMutation,
  recorded,
} from './fixtures'
import { csv } from '../src/utils/parseSeriesCsv.fixture'

// Open your own CSV (Data panel picker / window drop), remembered across reloads, back to the site's
// data. The site's CSV is the fixture's TEST_CSV (6 shows) unless a test routes its own.

const MINE = csv(
  row({ id: 501, name: 'Local One', poster: '' }),
  row({ id: 502, name: 'Local Two', poster: '' }),
  row({ id: 503, name: 'Local Three', poster: '' })
)
// These tests drive the hidden <input type=file> (Playwright's file chooser). Chromium also has the
// File System Access picker, which the app prefers — removed here; the follow tests stub it instead.
test.beforeEach(({ page }) => disableFilePicker(page))

const csvFile = (text: string, name = 'mine.csv') => ({
  name,
  mimeType: 'text/csv',
  buffer: Buffer.from(text),
})

async function openViaPanel(page: Page, file: ReturnType<typeof csvFile>) {
  await page.locator('#data-source').click()
  const chooser = page.waitForEvent('filechooser')
  await page.locator('#data-source-open').click()
  await (await chooser).setFiles(file)
}

test('a picked file replaces the shows in place, is named in the panel and survives a reload', async ({
  page,
}) => {
  // ~22 s in a full parallel run (2026-12-04) against the 30 s limit
  test.slow()
  let siteRequests = 0
  page.on('request', (r) => {
    if (r.url().endsWith('/tv_series.csv')) siteRequests++
  })
  await page.goto('/shows?sort=name')
  await expect(showCards(page)).toHaveCount(6)

  await openViaPanel(page, csvFile(MINE))
  await expect(showCards(page)).toHaveCount(3)
  await expect(showLinkNamed(page, 'Local Two')).toBeVisible()
  await expect(page).toHaveURL(/\/shows\?sort=name$/)
  await expect(page.getByText('Loaded mine.csv · 3 shows')).toBeVisible()
  await expect(page.locator('#data-source')).toHaveAttribute(
    'aria-label',
    'Data: local file in use'
  )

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

  // Back to the site's data, also after a reload right away (the file is forgotten at once; the
  // Undo offer keeps a copy in memory only)
  await page.locator('#data-source-site').click()
  await expect(showCards(page)).toHaveCount(6)
  await page.reload()
  await expect(showCards(page)).toHaveCount(6)
  await expect(page.locator('#data-source')).toHaveAttribute('aria-label', 'Data')
})

test('a file opened in one tab is offered in another; so is going back to the site', async ({
  page,
  newTab,
}) => {
  test.slow()
  await page.goto('/shows?sort=name')
  await expect(showCards(page)).toHaveCount(6)
  const other = await newTab()
  await other.goto('/shows?sort=name')
  await expect(showCards(other)).toHaveCount(6)

  await openViaPanel(page, csvFile(MINE))
  await expect(showCards(page)).toHaveCount(3)
  const offer = other.locator('#source-offer-notice')
  await expect(offer).toContainText('Another tab switched to mine.csv — switch here too?')
  // Nothing changes there unasked
  await expect(showCards(other)).toHaveCount(6)
  await offer.getByRole('button', { name: 'Switch' }).click()
  await expect(offer).toHaveCount(0)
  await expect(showCards(other)).toHaveCount(3)
  await expect(showLinkNamed(other, 'Local Two')).toBeVisible()
  await expect(other.locator('#data-source')).toHaveAttribute(
    'aria-label',
    'Data: local file in use'
  )

  // Back to the site's data in the first tab (after a reload: the panel opens fresh)
  await page.reload()
  await expect(showCards(page)).toHaveCount(3)
  await page.locator('#data-source').click()
  await page.locator('#data-source-site').click()
  await expect(showCards(page)).toHaveCount(6)
  await expect(offer).toContainText("Another tab switched to the site's data — switch here too?")
  await expect(offer).toContainText('mine.csv is no longer remembered')
  await expect(showCards(other)).toHaveCount(3)
  await offer.getByRole('button', { name: 'Switch' }).click()
  await expect(showCards(other)).toHaveCount(6)
  await expect(other.locator('#data-source')).toHaveAttribute('aria-label', 'Data')
})

test('dropping a CSV on the window opens it; the drop target shows during the drag', async ({
  page,
}) => {
  await page.goto('/shows')
  await expect(showCards(page)).toHaveCount(6)
  const dt = await page.evaluateHandle((text) => {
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

test('Undo after "Use the site\'s data" brings the file back; Recent reopens an earlier file', async ({
  page,
}) => {
  test.slow()
  await page.goto('/shows?sort=name')
  await expect(showCards(page)).toHaveCount(6)
  await openViaPanel(page, csvFile(MINE))
  await expect(showCards(page)).toHaveCount(3)

  await page.locator('#data-source').click()
  await page.locator('#data-source-site').click()
  await expect(showCards(page)).toHaveCount(6)
  await page.locator('#data-source-undo').click()
  await expect(showCards(page)).toHaveCount(3)
  await expect(page.locator('#data-source')).toHaveAttribute(
    'aria-label',
    'Data: local file in use'
  )

  // Another file, then mine.csv again from Recent (its stored copy)
  await openViaPanel(page, csvFile(TEST_CSV, 'other.csv'))
  await expect(page.getByText('Loaded other.csv · 6 shows')).toBeVisible()
  await page.locator('#data-source').click()
  await page.getByRole('button', { name: 'Open mine.csv again' }).click()
  await expect(showCards(page)).toHaveCount(3)
  await expect(page.getByText('Loaded mine.csv · 3 shows')).toBeVisible()
})

// CSV text from the clipboard (a spreadsheet's copy): a paste event, as the browser sends it
// The Data panel is open: its paste listener is attached (the button reflects that state)
const panelOpen = (page: Page) =>
  expect(page.locator('#data-source')).toHaveAttribute('aria-expanded', 'true')

const pasteText = (page: Page, text: string) =>
  page.evaluate((t) => {
    const data = new DataTransfer()
    data.setData('text/plain', t)
    document.body.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })
    )
  }, text)

test('CSV text pasted on the Data panel opens as "Pasted CSV"; other text says why', async ({
  page,
}) => {
  await page.goto('/shows?sort=name')
  await expect(showCards(page)).toHaveCount(6)
  await page.locator('#data-source').click()
  // The panel's paste listener is attached once it is open
  await panelOpen(page)
  await pasteText(page, NOT_A_LIBRARY_CSV)
  await expect(page.getByText(/Couldn't use Pasted CSV: .*missing required columns/)).toBeVisible()
  await expect(showCards(page)).toHaveCount(6)
  // The error toast is wide enough to cover the Data button, and the mouse (still there from the
  // click) holds it open by hovering: move away and let it close
  await page.mouse.move(0, 0)
  await expect(page.getByText(/Couldn't use Pasted CSV/)).toBeHidden()
  await page.locator('#data-source').click()
  await panelOpen(page)
  await pasteText(page, MINE)
  await expect(showCards(page)).toHaveCount(3)
  await expect(page.getByText('Loaded Pasted CSV · 3 shows')).toBeVisible()
  await page.locator('#data-source').click()
  await expect(page.locator('#data-source-current')).toContainText('Pasted CSV')
  // No file on disk behind it: never followed
  await expect(page.locator('#data-source-follow')).toHaveText('Copy — use Open again to update')
})

test('CSV text dragged in from another app opens like a dropped file', async ({ page }) => {
  await page.goto('/shows')
  await expect(showCards(page)).toHaveCount(6)
  const dt = await page.evaluateHandle((text) => {
    const transfer = new DataTransfer()
    transfer.setData('text/plain', text)
    return transfer
  }, MINE)
  await page.dispatchEvent('body', 'dragenter', { dataTransfer: dt })
  await expect(page.locator('#file-drop-overlay')).toBeVisible()
  await page.dispatchEvent('body', 'drop', { dataTransfer: dt })
  await expect(showCards(page)).toHaveCount(3)
  await expect(page.getByText('Loaded Pasted CSV · 3 shows')).toBeVisible()
})

test('an unusable file keeps the current shows and says why', async ({ page }) => {
  // Sending the 21 MB file through Playwright takes most of the default 30s
  test.slow()
  await page.goto('/shows')
  await expect(showCards(page)).toHaveCount(6)
  await openViaPanel(page, csvFile(NOT_A_LIBRARY_CSV, 'broken.csv'))
  await expect(page.getByText(/Couldn't use broken\.csv: .*missing required columns/)).toBeVisible()
  await expect(showCards(page)).toHaveCount(6)

  await openViaPanel(page, {
    name: 'huge.csv',
    mimeType: 'text/csv',
    buffer: Buffer.alloc(21 * 1024 * 1024, 'a'),
  })
  await expect(page.getByText("Couldn't use huge.csv: it is larger than 20 MB")).toBeVisible()
  await expect(showCards(page)).toHaveCount(6)
})

test.describe('no site CSV', () => {
  test.use({ allowConsoleErrors: allowProvokedErrors('Failed to load resource|404') })

  test('the not-found error offers a local file', async ({ page }) => {
    await page.route(CSV_GLOB, (r) => r.fulfill({ status: 404, body: '' }))
    await page.goto('/shows')
    await expect(content(page)).toContainText('Data file not found')
    const chooser = page.waitForEvent('filechooser')
    await page.locator('#error-open-file').click()
    await (await chooser).setFiles(csvFile(MINE))
    await expect(showCards(page)).toHaveCount(3)
  })
})

test.describe('host answers with the app page', () => {
  // SPA hosts (and Vite's own dev fallback) rewrite a missing CSV to index.html with a 200
  test('a web page instead of the CSV reads as "not found" and offers a local file', async ({
    page,
  }) => {
    await page.route(CSV_GLOB, (r) =>
      r.fulfill({
        status: 200,
        contentType: 'text/html',
        body: '<!doctype html>\n<html><head><title>TV</title></head><body><div id="root"></div></body></html>',
      })
    )
    await page.goto('/shows')
    await expect(content(page)).toContainText('Data file not found')
    await expect(content(page)).toContainText('web page')
    const chooser = page.waitForEvent('filechooser')
    await page.locator('#error-open-file').click()
    await (await chooser).setFiles(csvFile(MINE))
    await expect(showCards(page)).toHaveCount(3)
  })
})

test('?data=demo on the dev server shows the demo set for that visit only', async ({ page }) => {
  await page.goto('/shows?data=demo&q=Harbor+Lights')
  await expect(showLinkNamed(page, 'Harbor Lights')).toBeVisible()
  await expect(page.locator('#refresh-data')).toBeDisabled()
  // The clean set: no warning banner (v0.4.223)
  await expect(page.locator('#csv-warnings')).toHaveCount(0)
  await page.goto('/shows')
  await expect(showCards(page)).toHaveCount(6)
  await expect(showLinkNamed(page, 'Harbor Lights')).toHaveCount(0)
})

test('?data=demo-edge on the dev server adds the edge rows: the warning banner shows', async ({
  page,
}) => {
  await page.goto('/?data=demo-edge')
  const banner = page.locator('#csv-warnings')
  await expect(banner).toBeVisible()
  await expect(banner).toContainText('skipped')
})

test('a big file shows how far its background parse has got, then its shows', async ({ page }) => {
  // Every text the progress chip shows, recorded as it changes (the parse may be quick)
  await recordOnMutation(
    page,
    'progress',
    () => document.getElementById('file-open-progress-label')?.textContent
  )
  // ~2 MB: 4× the 500 KB worker threshold (WORKER_MIN_CHARS), so the parse lasts long enough for
  // the chip to paint even on a fast machine (~600 KB left a frame-wide margin; ~5 MB needed
  // test.slow())
  const rows: string[] = []
  for (let i = 1, length = 0; length < 2_000_000; i++) {
    const r = row({ id: 1000 + i, name: `Big Show ${i}`, poster: '' })
    rows.push(r)
    length += r.length + 1
  }
  await page.goto('/shows?sort=name')
  await expect(showCards(page)).toHaveCount(6)
  await openViaPanel(page, csvFile(csv(...rows), 'big.csv'))
  await expect(showLinkNamed(page, 'Big Show 1')).toBeVisible()
  await expect(page.locator('#file-open-progress')).toHaveCount(0)
  const seen = await recorded<string>(page, 'progress')
  expect(seen.length).toBeGreaterThan(0)
  for (const text of seen) expect(text).toMatch(/^Reading big\.csv… \d{1,3}%$/)
})
