import {
  test,
  expect,
  allowProvokedErrors,
  content,
  controlVisibility,
  CSV_GLOB,
  header,
  row,
  setVisibility,
  showCards,
  showLinkNamed,
  sidebarItem,
} from './fixtures'
import { csv } from '../src/utils/parseSeriesCsv.fixture'

// App shell controls: header Refresh data, sidebar logo and collapsed labels.
// (Theme previews: theme.spec.ts; bottom-nav tap-to-top: mobile-nav.spec.ts.)

test.describe('Refresh data', () => {
  // The provoked failed refresh request
  test.use({ allowConsoleErrors: allowProvokedErrors('Failed to load resource|500') })

  test('new rows appear in place: URL kept, no skeleton; the tooltip says how old the data is', async ({
    page,
  }) => {
    let body = csv(
      row({ id: 1, name: 'Alpha', poster: '' }),
      row({ id: 2, name: 'Beta', poster: '' })
    )
    await page.route(CSV_GLOB, (r) => r.fulfill({ status: 200, contentType: 'text/csv', body }))
    await page.goto('/shows?sort=name')
    await expect(showCards(page)).toHaveCount(2)

    const refresh = page.locator('#refresh-data')
    await refresh.hover()
    await expect(page.getByRole('tooltip')).toContainText('Loaded just now')

    body = csv(
      row({ id: 1, name: 'Alpha', poster: '' }),
      row({ id: 2, name: 'Beta', poster: '' }),
      row({ id: 3, name: 'Gamma', poster: '' })
    )
    await refresh.click()
    await expect(showLinkNamed(page, 'Gamma')).toBeVisible()
    await expect(page).toHaveURL(/\/shows\?sort=name$/)
    await expect(content(page).locator('.page-skeleton')).toHaveCount(0)
  })

  test('load timing: performance measures after load; the dev tooltip shows the durations', async ({
    page,
  }) => {
    await page.goto('/stats')
    await expect(page.locator('.recharts-wrapper').first()).toBeVisible()
    const names = await page.evaluate(() =>
      performance.getEntriesByType('measure').map((m) => m.name)
    )
    expect(names).toEqual(
      expect.arrayContaining([
        'tvdash:fetch',
        'tvdash:parse',
        'tvdash:data-shown',
        'tvdash:first-chart',
      ])
    )
    await page.locator('#refresh-data').hover()
    await expect(page.getByRole('tooltip')).toContainText(/fetch \d+ ms · parse \d+ ms/)
  })

  test('a failed refresh keeps the data and says so', async ({ page }) => {
    let fail = false
    await page.route(CSV_GLOB, (r) =>
      fail ? r.fulfill({ status: 500, body: 'boom' }) : r.fallback()
    )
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
    // The label and its go-to keys (0.4.211)
    await expect(page.getByRole('tooltip')).toHaveText('Statistics G T')
  })
})

test.describe('refresh on returning to the tab', () => {
  test.use({ allowConsoleErrors: allowProvokedErrors('Failed to load resource|500') })

  test.beforeEach(({ page }) => controlVisibility(page))

  test('back after 30s+ → new rows in place; sooner → no request; a failure stays silent', async ({
    page,
  }) => {
    await page.clock.install()
    let body = csv(row({ id: 1, name: 'Alpha', poster: '' }))
    let fail = false
    let requests = 0
    await page.route(CSV_GLOB, (r) => {
      requests++
      return fail
        ? r.fulfill({ status: 500, body: 'boom' })
        : r.fulfill({ status: 200, contentType: 'text/csv', body })
    })
    await page.goto('/shows?sort=name')
    await expect(showCards(page)).toHaveCount(1)
    expect(requests).toBe(1)

    // Back within 10s: nothing
    await setVisibility(page, 'hidden')
    await page.clock.fastForward(10_000)
    await setVisibility(page, 'visible')
    await page.waitForTimeout(300)
    expect(requests).toBe(1)

    // Away for a minute while a row is added: picked up without a click
    await setVisibility(page, 'hidden')
    body = csv(row({ id: 1, name: 'Alpha', poster: '' }), row({ id: 2, name: 'Gamma', poster: '' }))
    await page.clock.fastForward(60_000)
    await setVisibility(page, 'visible')
    await expect(showLinkNamed(page, 'Gamma')).toBeVisible()
    await expect(page).toHaveURL(/\/shows\?sort=name$/)
    await expect(content(page).locator('.page-skeleton')).toHaveCount(0)

    // A failed automatic refresh keeps the data and shows no message
    fail = true
    await setVisibility(page, 'hidden')
    await page.clock.fastForward(60_000)
    await setVisibility(page, 'visible')
    await expect.poll(() => requests).toBe(3)
    await expect(showCards(page)).toHaveCount(2)
    await expect(page.getByText("Couldn't refresh the data")).toHaveCount(0)
  })
})

test.describe('conditional refresh', () => {
  test('the dev server sends validators for static files', async ({ page }) => {
    const res = await page.request.get('/tv.svg')
    expect(res.headers()['etag']).toBeTruthy()
  })

  test('an unchanged CSV answers 304: same shows, "Loaded just now"', async ({ page }) => {
    const body = csv(row({ id: 1, name: 'Alpha', poster: '' }))
    const seen: (string | undefined)[] = []
    await page.route(CSV_GLOB, (r) => {
      const tag = r.request().headers()['if-none-match']
      seen.push(tag)
      return tag === '"v1"'
        ? r.fulfill({ status: 304, headers: { ETag: '"v1"' } })
        : r.fulfill({ status: 200, contentType: 'text/csv', headers: { ETag: '"v1"' }, body })
    })
    await page.goto('/shows')
    await expect(showCards(page)).toHaveCount(1)
    await page.locator('#refresh-data').click()
    await expect.poll(() => seen.length).toBe(2)
    expect(seen).toEqual([undefined, '"v1"'])
    await expect(showCards(page)).toHaveCount(1)
    await expect(page.getByText("Couldn't refresh the data")).toHaveCount(0)
    await page.locator('#refresh-data').hover()
    await expect(page.getByRole('tooltip')).toContainText('Loaded just now')
  })
})

// canonical-urls (0.4.214): aliases and one spelling per page URL
test.describe('canonical URLs', () => {
  test('an alias lands on the page, query kept; Back skips the alias', async ({ page }) => {
    await page.goto('/')
    await expect(header(page, 'Dashboard')).toBeVisible()
    await page.goto('/statistics?tab=ratings')
    await expect(page).toHaveURL(/\/stats\?tab=ratings$/)
    await expect(header(page, 'Statistics')).toBeVisible()
    await page.goBack()
    await expect(header(page, 'Dashboard')).toBeVisible()
  })

  test('an odd spelling is replaced by the canonical one', async ({ page }) => {
    await page.goto('/Stats/')
    await expect(page).toHaveURL(/\/stats$/)
    await page.goto('/Shows/1/')
    await expect(page).toHaveURL(/\/shows\/1$/)
  })

  test('a path that matches no page keeps its spelling', async ({ page }) => {
    await page.goto('/Wp-Admin')
    await expect(header(page, 'Page not found')).toBeVisible()
    await expect(page).toHaveURL(/\/Wp-Admin$/)
  })
})
