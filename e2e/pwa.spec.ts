import type { BrowserContext, Page } from '@playwright/test'
import {
  test,
  expect,
  content,
  CSV_GLOB,
  showCards,
  pickTheme,
  spaNavigate,
  TEST_CSV,
} from './fixtures'
import { THEMES } from '../src/themes'

// Runs only via playwright.pwa.config.ts (`npm run e2e:pwa`): a production build on `vite preview`,
// service workers allowed.
//
// CSV seeding: once the service worker controls the page, the CSV fetch is made *by the SW*,
// which `page.route` never sees — so TEST_CSV is served with `context.route` (Chromium applies
// it to SW traffic too) and the page-level CSV route is off (`csv: null`). The real
// public/tv_series.csv copied into dist/ is therefore never read. Going offline = unroute the
// CSV + `context.setOffline(true)`: the SW doesn't cache the CSV, so offline data comes from the
// app's own saved copy in IndexedDB (written on the online visit).
test.use({ csv: null, allowConsoleErrors: /ERR_INTERNET_DISCONNECTED|Failed to load resource/ })

async function serveCsv(context: BrowserContext) {
  await context.route(CSV_GLOB, (r) =>
    r.fulfill({ status: 200, contentType: 'text/csv', body: TEST_CSV })
  )
}

// First visit installs the SW, but (prompt mode, no clients.claim) it only controls the page
// after a reload.
async function visitControlled(page: Page) {
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await expect(content(page)).toContainText('Alpha')
}

test('exposes a valid manifest and registers a service worker', async ({ page, context }) => {
  await serveCsv(context)
  await page.goto('/')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBeTruthy()
  const manifest = await (await page.request.get(href!)).json()
  expect(manifest).toMatchObject({ name: 'TV Dashboard', start_url: '/', display: 'standalone' })
  const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes)
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']))
  expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true)
  // "Open with" a CSV in the installed app: the handler opens the app with ?launch=file
  expect(manifest.file_handlers).toEqual([
    { action: './?launch=file', accept: { 'text/csv': ['.csv'] } },
  ])
  expect(new URL(manifest.file_handlers[0].action, new URL(href!, page.url())).href).toBe(
    new URL('/?launch=file', page.url()).href
  )
  for (const icon of manifest.icons)
    expect((await page.request.get(icon.src)).ok(), icon.src).toBe(true)

  const scope = await page.evaluate(() => navigator.serviceWorker.ready.then((r) => r.scope))
  expect(scope).toBe(new URL('/', page.url()).href)
})

test('works offline after one visit: every page, cached data, offline notice', async ({
  page,
  context,
}) => {
  await serveCsv(context)
  await visitControlled(page)
  const notice = page.getByText('Offline — showing saved data')
  await expect(notice).toHaveCount(0)

  await context.unroute(CSV_GLOB)
  await context.setOffline(true)
  await page.reload()
  await expect(content(page)).toContainText('Alpha') // Dashboard from the cached CSV
  await expect(notice).toBeVisible()

  await spaNavigate(page, '/shows')
  await expect(page.locator('#shows-search')).toBeVisible()
  await expect(showCards(page)).toHaveCount(6)
  await spaNavigate(page, '/stats')
  await expect(page.locator('.ant-tabs')).toBeVisible()

  // Deep link straight into Show Detail, offline → navigateFallback serves the app shell
  await page.goto('/shows/3')
  await expect(content(page)).toContainText('Fraction')
  await expect(notice).toBeVisible()

  await context.setOffline(false)
  await expect(notice).toHaveCount(0)
})

test('a file URL opened in a tab is not swallowed by the app-shell fallback', async ({
  page,
  context,
}) => {
  await serveCsv(context)
  await visitControlled(page)
  // Chrome downloads a text/csv navigation — the app shell would have rendered "Page not found"
  const download = page.waitForEvent('download')
  await page.goto('/tv_series.csv').catch(() => {}) // "Download is starting" aborts the navigation
  expect((await download).suggestedFilename()).toBe('tv_series.csv')
})

test('theme-color meta follows the active theme', async ({ page, context }) => {
  await serveCsv(context)
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  const meta = page.locator('meta[name="theme-color"]')
  await expect(meta).toHaveAttribute('content', THEMES['Default Dark'].headerBg)

  await pickTheme(page, 'Default Light')
  await expect(meta).toHaveAttribute('content', THEMES['Default Light'].headerBg)
})

test('a refresh through the service worker works with an unchanged CSV (304 or 200)', async ({
  page,
  context,
}) => {
  // The CSV answers 304 to a matching If-None-Match — it must pass through the SW-controlled page
  await context.route(CSV_GLOB, (r) =>
    r.request().headers()['if-none-match'] === '"v1"'
      ? r.fulfill({ status: 304, headers: { ETag: '"v1"' } })
      : r.fulfill({
          status: 200,
          contentType: 'text/csv',
          headers: { ETag: '"v1"' },
          body: TEST_CSV,
        })
  )
  await visitControlled(page)
  await page.locator('#refresh-data').click()
  await expect(page.locator('#refresh-data')).not.toHaveAttribute('aria-busy', 'true')
  await expect(page.getByText("Couldn't refresh the data")).toHaveCount(0)
  await expect(content(page)).toContainText('Alpha')
})
