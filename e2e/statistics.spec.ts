import { test, expect, content, exactText, pickOption, row, sidebarItem, type Page } from './fixtures'
import { csv } from '../src/utils/parseSeriesCsv.fixture'

// 5 shows: Drama is the top genre (3), "Net" the top network (3) then "A Very Long Network Name
// Plus" (2 — 29 chars, truncated on the axis), years 1994–2015 (two in the 1990s), Alpha first in the scatter
const LONG_NET = 'A Very Long Network Name Plus'
test.use({
  reducedMotion: 'reduce', // no slice / bar animation to wait for before clicking
  csv: csv(
    row({ id: 1, name: 'Alpha', genres: 'Drama', year: '1994', rating: '8.5', lang: 'ja', networks: LONG_NET, runtimeWatched: '600', poster: '' }),
    row({ id: 2, name: 'Beta', genres: 'Drama,Crime', year: '1998', rating: '6.0', lang: 'ko', networks: LONG_NET, runtimeWatched: '300', poster: '' }),
    row({ id: 3, name: 'Gamma', genres: 'Drama', year: '2005', rating: '8.96', networks: 'Net', runtimeWatched: '200', poster: '' }),
    row({ id: 4, name: 'Delta', genres: 'Comedy', year: '2012', rating: '7.0', networks: 'Net', runtimeWatched: '100', poster: '' }),
    row({ id: 5, name: 'Epsilon', genres: 'Crime', year: '2015', rating: '', networks: 'Net', runtimeWatched: '50', poster: '' }),
  ),
})

const card = (page: Page, title: string) =>
  content(page).locator('.ant-card', { has: page.locator('.ant-card-head-title', { hasText: exactText(title) }) })
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true })
const expectTab = (page: Page, name: string) => expect(tab(page, name)).toHaveAttribute('aria-selected', 'true')
const count = (page: Page, n: number) => expect(content(page)).toContainText(`${n} of 5 shows`)

test.describe('chart group in the URL', () => {
  test('Ratings survives a reload', async ({ page }) => {
    await page.goto('/stats')
    await tab(page, 'Ratings').click()
    await expect(page).toHaveURL(/\/stats\?tab=ratings$/)
    await page.reload()
    await expectTab(page, 'Ratings')
  })

  test('Back returns to the previous group', async ({ page }) => {
    await page.goto('/stats')
    await expectTab(page, 'Overview')
    await tab(page, 'Watch Time').click()
    await expect(page).toHaveURL(/\?tab=watchtime$/)
    await page.goBack()
    await expect(page).toHaveURL(/\/stats$/)
    await expectTab(page, 'Overview')
  })

  test('an unknown group shows Overview and is removed from the URL', async ({ page }) => {
    await page.goto('/stats?tab=nope')
    await expectTab(page, 'Overview')
    await expect(page).toHaveURL(/\/stats$/)
  })
})

test.describe('drill-down', () => {
  test('Top Genres: the Drama slice lists its 3 shows', async ({ page }) => {
    await page.goto('/stats')
    const genres = card(page, 'Top Genres')
    const drama = genres.locator('.recharts-pie-sector').first() // largest first
    await drama.hover()
    await expect(genres.locator('.recharts-tooltip-wrapper')).toContainText('Click to view shows')
    await drama.click()
    await expect(page).toHaveURL(/\/shows\?genre=Drama$/)
    await count(page, 3)
  })

  test('Watch Time by Decade: the 1990s point → that decade', async ({ page }) => {
    await page.goto('/stats?tab=watchtime')
    await card(page, 'Watch Time by Decade').locator('.recharts-area-dot').first().click()
    // 1990–1999, clamped by Shows to the library's earliest year
    await expect(page).toHaveURL(/\/shows\?years=1994-1999$/)
    await count(page, 2)
  })

  test('Top Networks: a truncated label filters by the full name', async ({ page }) => {
    await page.goto('/stats?tab=people')
    const chart = card(page, 'Top Networks')
    // Recharts wraps a tick into <tspan>s, so check the shortened text, not one exact string
    const axis = chart.locator('.recharts-yAxis')
    await expect(axis).toContainText('Networ…')
    await expect(axis).not.toContainText('Name Plus')
    await chart.locator('.recharts-bar-rectangle').nth(1).click() // Net (3) is the first bar
    await expect(page).toHaveURL(/\/shows\?network=A\+Very\+Long\+Network\+Name\+Plus$/)
    await count(page, 2)
  })

  test('Rating vs Popularity: a dot opens that show; Back lands on the same group', async ({ page }) => {
    await page.goto('/stats')
    await tab(page, 'Ratings').click()
    await card(page, 'Rating vs Popularity').locator('.recharts-scatter-symbol').first().click()
    await expect(page).toHaveURL(/\/shows\/1$/)
    await expect(content(page)).toContainText('Alpha')
    await page.goBack()
    await expect(page).toHaveURL(/\/stats\?tab=ratings$/)
    await expectTab(page, 'Ratings')
  })

  test('Age Rating Distribution is not drillable', async ({ page }) => {
    await page.goto('/stats')
    const ages = card(page, 'Age Rating Distribution')
    const bar = ages.locator('.recharts-bar-rectangle').first()
    await bar.hover()
    await expect(ages.locator('.recharts-tooltip-wrapper')).toContainText('shows')
    await expect(ages.locator('.recharts-tooltip-wrapper')).not.toContainText('Click to view')
    await bar.click()
    await page.waitForTimeout(300) // a navigation would have started by now
    await expect(page).toHaveURL(/\/stats$/)
  })
})

test.describe('scope', () => {
  const summary = (page: Page) => page.locator('#stats-scope-summary')

  test('scoping to Crime narrows the page; Clear brings the whole library back', async ({ page }) => {
    await page.goto('/stats')
    await expect(summary(page)).toHaveCount(0)
    await pickOption(page, 'stats-scope-genre', 'Crime')
    await expect(page).toHaveURL(/\/stats\?genre=Crime$/)
    await expect(summary(page)).toHaveText('Statistics for 2 of 5 shows')
    await expect(card(page, 'Top Genres').locator('.recharts-pie-sector')).toHaveCount(2) // Crime + Drama (Beta)
    await content(page).getByRole('button', { name: 'Clear scope' }).click()
    await expect(page).toHaveURL(/\/stats$/)
    await expect(summary(page)).toHaveCount(0)
    await expect(card(page, 'Top Genres').locator('.recharts-pie-sector')).toHaveCount(3)
  })

  test('the scope is not remembered: Statistics from the nav is the whole library', async ({ page }) => {
    await page.goto('/stats?genre=Comedy')
    await expect(summary(page)).toHaveText('Statistics for 1 of 5 shows')
    await sidebarItem(page, 'Dashboard').click()
    await sidebarItem(page, 'Statistics').click()
    await expect(page).toHaveURL(/\/stats$/)
    await expect(summary(page)).toHaveCount(0)
  })

  test('a scoped URL with a chart group opens both', async ({ page }) => {
    await page.goto('/stats?tab=ratings&genre=Comedy')
    await expectTab(page, 'Ratings')
    await expect(summary(page)).toHaveText('Statistics for 1 of 5 shows')
    await expect(card(page, 'Rating vs Popularity').locator('.recharts-scatter-symbol')).toHaveCount(1)
  })

  test('drill-down keeps the scope: Crime + the 1990s point', async ({ page }) => {
    await page.goto('/stats?tab=watchtime&genre=Crime')
    await card(page, 'Watch Time by Decade').locator('.recharts-area-dot').first().click()
    await expect(page).toHaveURL(/\/shows\?genre=Crime&years=1994-1999$/) // 1990–1999, clamped by Shows
    await count(page, 1)
  })

  test('an empty scope shows a message and Clear scope instead of charts', async ({ page }) => {
    await page.goto('/stats?genre=Comedy&genre=Crime')
    await expect(content(page)).toContainText('No shows in this scope')
    await expect(content(page).locator('.recharts-wrapper')).toHaveCount(0)
    await content(page).locator('.ant-empty').getByRole('button', { name: 'Clear scope' }).click()
    await expect(page).toHaveURL(/\/stats$/)
    await expect(card(page, 'Top Genres')).toBeVisible()
  })

  test('invalid scope values are dropped without a history entry', async ({ page }) => {
    await page.goto('/stats?genre=Nope&progress=halfway&q=x&tab=people')
    await expect(page).toHaveURL(/\/stats\?tab=people$/)
    await expect(summary(page)).toHaveCount(0)
  })

  test('scope fields have ids', async ({ page }) => {
    await page.goto('/stats')
    for (const id of ['#stats-scope-genre', '#stats-scope-genre-mode', '#stats-scope-status', '#stats-scope-progress', '#stats-scope-years']) {
      await expect(page.locator(id), id).toHaveCount(1)
    }
  })

  test.describe('at 375px', () => {
    test.use({ viewport: { width: 375, height: 800 } })

    test('the scope controls sit behind a Scope button', async ({ page }) => {
      await page.goto('/stats')
      await expect(page.locator('#stats-scope-genre')).toHaveCount(0)
      await page.locator('#stats-scope-toggle').click()
      await pickOption(page, 'stats-scope-genre', 'Crime')
      await expect(summary(page)).toHaveText('Statistics for 2 of 5 shows')
      await expect(page.locator('#stats-scope-toggle')).toHaveAccessibleName('Scope, 1 active')
    })
  })
})

