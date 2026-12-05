import {
  test,
  expect,
  content,
  exactText,
  pickOption,
  row,
  sidebarItem,
  type Page,
  stableBox,
  stableInnerTexts,
} from './fixtures'
import { csv } from '../src/utils/parseSeriesCsv.fixture'
import { channels, contrast } from '../src/utils/contrast.fixture'

// 5 shows: Drama is the top genre (3), "Net" the top network (3) then "A Very Long Network Name
// Plus" (2 — 29 chars, truncated on the axis), years 1994–2015 (two in the 1990s), Alpha first in the scatter
const LONG_NET = 'A Very Long Network Name Plus'
test.use({
  reducedMotion: 'reduce', // no slice / bar animation to wait for before clicking
  csv: csv(
    row({
      id: 1,
      name: 'Alpha',
      genres: 'Drama',
      year: '1994',
      rating: '8.5',
      lang: 'ja',
      networks: LONG_NET,
      runtimeWatched: '600',
      poster: '',
    }),
    row({
      id: 2,
      name: 'Beta',
      genres: 'Drama,Crime',
      year: '1998',
      rating: '6.0',
      lang: 'ko',
      networks: LONG_NET,
      runtimeWatched: '300',
      poster: '',
    }),
    row({
      id: 3,
      name: 'Gamma',
      genres: 'Drama',
      year: '2005',
      rating: '8.96',
      networks: 'Net',
      runtimeWatched: '200',
      poster: '',
    }),
    row({
      id: 4,
      name: 'Delta',
      genres: 'Comedy',
      year: '2012',
      rating: '7.0',
      networks: 'Net',
      runtimeWatched: '100',
      poster: '',
    }),
    row({
      id: 5,
      name: 'Epsilon',
      genres: 'Crime',
      year: '2015',
      rating: '',
      networks: 'Net',
      runtimeWatched: '50',
      poster: '',
    })
  ),
})

const card = (page: Page, title: string) =>
  content(page).locator('.ant-card', {
    has: page.locator('.ant-card-head-title', { hasText: exactText(title) }),
  })
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true })
const expectTab = (page: Page, name: string) =>
  expect(tab(page, name)).toHaveAttribute('aria-selected', 'true')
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
    // Recharts wraps a tick into <tspan>s, so check the shortened text, not one exact string.
    // Recharts 3 draws the labels in their own z-index layer, outside the .recharts-yAxis group
    const axis = chart.locator('.recharts-yAxis-tick-labels')
    await expect(axis).toContainText('Networ…')
    await expect(axis).not.toContainText('Name Plus')
    await chart.locator('.recharts-bar-rectangle').nth(1).click() // Net (3) is the first bar
    await expect(page).toHaveURL(/\/shows\?network=A\+Very\+Long\+Network\+Name\+Plus$/)
    await count(page, 2)
  })

  test('Rating vs Popularity: a dot opens that show; Back lands on the same group', async ({
    page,
  }) => {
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

  test('scoping to Crime narrows the page; Clear brings the whole library back', async ({
    page,
  }) => {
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

  test('the scope is not remembered: Statistics from the nav is the whole library', async ({
    page,
  }) => {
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
    await expect(
      card(page, 'Rating vs Popularity').locator('.recharts-scatter-symbol')
    ).toHaveCount(1)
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
    for (const id of [
      '#stats-scope-genre',
      '#stats-scope-genre-mode',
      '#stats-scope-status',
      '#stats-scope-progress',
      '#stats-scope-years',
    ]) {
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

test.describe('chart cards', () => {
  test.describe('themed tooltip', () => {
    test.use({ theme: 'Default Dark' })

    test('Top Networks tooltip is dark with readable text', async ({ page }) => {
      await page.goto('/stats?tab=people')
      const chart = card(page, 'Top Networks')
      await chart.locator('.recharts-bar-rectangle').first().hover()
      const box = chart.locator('.recharts-default-tooltip')
      await expect(box).toBeVisible()
      const { bg, fg } = await box.evaluate((el) => {
        const s = getComputedStyle(el)
        const item = el.querySelector('.recharts-tooltip-item') ?? el
        return { bg: s.backgroundColor, fg: getComputedStyle(item).color }
      })
      const [r, g, b] = channels(bg)
      expect(r + g + b).toBeLessThan(3 * 80) // dark, not Recharts' white box
      expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5)
    })
  })

  test.describe('empty chart', () => {
    test.use({
      csv: csv(
        row({ id: 1, name: 'Alpha', age: '', poster: '' }),
        row({ id: 2, name: 'Beta', age: 'N/A', poster: '' })
      ),
    })

    test('no age ratings → Age Rating Distribution says so, without a chart', async ({ page }) => {
      await page.goto('/stats')
      const ages = card(page, 'Age Rating Distribution')
      await expect(ages).toContainText('No age rating data')
      await expect(ages.locator('.recharts-surface')).toHaveCount(0)
      // Other charts still render
      await expect(card(page, 'Top Genres').locator('.recharts-wrapper')).toBeVisible()
    })
  })

  test('the Dashboard Explore card states the chart count', async ({ page }) => {
    await page.goto('/')
    await expect(content(page)).toContainText('16 charts on genres, ratings, watch time, and more')
  })
})

test.describe('table view and expanded chart', () => {
  test('Top Genres as table: genres in pie order, pie hidden, back to chart', async ({ page }) => {
    await page.goto('/stats')
    const genres = card(page, 'Top Genres')
    await expect(genres.locator('.recharts-legend-item-text').first()).toBeVisible()
    const pieOrder = await stableInnerTexts(genres.locator('.recharts-legend-item-text'))
    await page.locator('#chart-genres-table').click()
    await expect(page.locator('#chart-genres-table')).toHaveAttribute('aria-pressed', 'true')
    await expect(genres.locator('.recharts-wrapper')).toHaveCount(0)
    const rows = genres.locator('.ant-table-tbody tr.ant-table-row')
    await expect(rows.first()).toContainText('Drama')
    const labels = await stableInnerTexts(rows.locator('td:first-child'))
    expect(labels).toEqual(pieOrder)
    await expect(rows.first().locator('td').nth(1)).toHaveText('3')
    // Other cards unaffected
    await expect(card(page, 'Status Breakdown').locator('.recharts-wrapper')).toBeVisible()
    await page.locator('#chart-genres-table').click()
    await expect(genres.locator('.recharts-wrapper')).toBeVisible()
  })

  test('keyboard: Tab to Drama in the table + Enter → Shows filtered, scope kept', async ({
    page,
  }) => {
    await page.goto('/stats?status=Ended')
    await page.locator('#chart-genres-table').click()
    const drama = card(page, 'Top Genres').getByRole('link', { name: /Drama/ })
    // Reach it with Tab from the toggle (no mouse on the link)
    await page.locator('#chart-genres-table').focus()
    for (let i = 0; i < 10 && !(await drama.evaluate((el) => el === document.activeElement)); i++)
      await page.keyboard.press('Tab')
    await expect(drama).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/shows\?/)
    await expect(page).toHaveURL(/genre=Drama/)
    await expect(page).toHaveURL(/status=Ended/)
    await count(page, 3)
  })

  test('Actors table has plain names, no links', async ({ page }) => {
    await page.goto('/stats?tab=people')
    const people = card(page, 'Top Actors & Creators')
    await page.locator('#chart-people-table').click()
    await expect(people.locator('.ant-table-tbody tr.ant-table-row').first()).toBeVisible()
    await expect(people.locator('.ant-table-tbody a')).toHaveCount(0)
  })

  test('expand the scatter: taller, dot opens the show and closes the dialog', async ({ page }) => {
    await page.goto('/stats?tab=ratings')
    const scatter = card(page, 'Rating vs Popularity')
    const cardHeight = (await stableBox(scatter.locator('.recharts-wrapper'))).height
    await page.locator('#chart-ratingPopularity-expand').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    const chart = dialog.locator('.recharts-wrapper')
    await expect(chart).toBeVisible()
    await expect
      .poll(async () => (await chart.boundingBox())?.height ?? 0)
      .toBeGreaterThan(cardHeight)
    const dot = dialog.locator('.recharts-scatter-symbol').first()
    await dot.hover()
    await expect(dialog.locator('.recharts-tooltip-wrapper')).toContainText(
      'Click to open the show'
    )
    await dot.click()
    await expect(page).toHaveURL(/\/shows\/\d+$/)
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('Escape closes the dialog and focus returns to Expand; shortcuts off while open', async ({
    page,
  }) => {
    await page.goto('/stats?tab=ratings')
    const expand = page.locator('#chart-ratingPopularity-expand')
    await expand.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await page.keyboard.press('g')
    await page.keyboard.press('s')
    await expect(page).toHaveURL(/\/stats\?tab=ratings$/)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(expand).toBeFocused()
  })
})

test.describe('stat tiles', () => {
  const tileTitle = (page: Page, title: string) =>
    content(page).locator('.ant-statistic-title', { hasText: exactText(title) })
  // `has` is relative to the card: a content-rooted locator would never match inside it
  const tile = (page: Page, title: string) =>
    content(page).locator('.ant-card', {
      has: page.locator('.ant-statistic-title', { hasText: exactText(title) }),
    })

  test('twelve tiles: one Hours tile with minutes / years on hover, no Minutes / Years tiles', async ({
    page,
  }) => {
    await page.goto('/stats')
    await expect(tileTitle(page, 'Hours Watched')).toBeVisible()
    await expect(content(page).locator('.ant-statistic-title')).toHaveCount(12)
    await expect(tileTitle(page, 'Minutes Watched')).toHaveCount(0)
    await expect(tileTitle(page, 'Years Watched')).toHaveCount(0)
    for (const t of ['Completed Shows', 'Not Started', 'Avg Episode Runtime', 'Most-Watched Show'])
      await expect(tileTitle(page, t)).toBeVisible()
    await expect(tile(page, 'Hours Watched').locator('[title]').first()).toHaveAttribute(
      'title',
      /h · .* min · .* years$/
    )
  })

  test('Top Genre tile → Shows filtered to that genre', async ({ page }) => {
    await page.goto('/stats')
    const link = content(page).getByRole('link', { name: 'Top Genre: Drama — view shows' })
    await link.click()
    await expect(page).toHaveURL(/\/shows\?genre=Drama$/)
    await count(page, 3)
  })

  test.describe('progress tiles', () => {
    // Crime: one completed, one not started; Drama: one completed
    test.use({
      csv: csv(
        row({
          id: 1,
          name: 'Done Crime',
          genres: 'Crime',
          episodesWatched: '30',
          totalEpisodes: '30',
          poster: '',
        }),
        row({
          id: 2,
          name: 'New Crime',
          genres: 'Crime',
          episodesWatched: '0',
          runtimeWatched: '0',
          seasonsWatched: '',
          poster: '',
        }),
        row({
          id: 3,
          name: 'Done Drama',
          genres: 'Drama',
          episodesWatched: '30',
          totalEpisodes: '30',
          poster: '',
        })
      ),
    })

    test('scoped to Crime: Completed Shows links to completed Crime shows, the same count', async ({
      page,
    }) => {
      await page.goto('/stats?genre=Crime')
      const link = content(page).getByRole('link', { name: /^Completed Shows: 1 — view shows$/ })
      const params = new URL((await link.getAttribute('href'))!, 'http://x').searchParams
      expect(params.getAll('genre')).toEqual(['Crime'])
      expect(params.get('progress')).toBe('completed')
      await link.click()
      await expect(content(page)).toContainText('1 of 3 shows')
    })

    test('a count of 0, or another progress in the scope → no link', async ({ page }) => {
      // Scoped to not-started shows: Completed is 0 (and its list would ignore the scope's progress)
      await page.goto('/stats?progress=notStarted')
      await expect(tileTitle(page, 'Completed Shows')).toBeVisible()
      await expect(content(page).getByRole('link', { name: /^Completed Shows:/ })).toHaveCount(0)
      await expect(
        content(page).getByRole('link', { name: /^Not Started: 1 — view shows$/ })
      ).toBeVisible()
    })
  })

  test('Most-Watched Show tile opens the show', async ({ page }) => {
    await page.goto('/stats')
    await content(page).getByRole('link', { name: 'Most-Watched Show: Alpha — open show' }).click()
    await expect(page).toHaveURL(/\/shows\/1$/)
  })

  test('the info button explains Completion Rate on keyboard focus', async ({ page }) => {
    await page.goto('/stats')
    await content(page).getByRole('button', { name: 'About Completion Rate' }).focus()
    await expect(page.getByRole('tooltip')).toContainText(
      'Episodes watched divided by total episodes'
    )
  })

  test('reduced motion: final values at once', async ({ page }) => {
    await page.goto('/stats')
    const value = tile(page, 'Shows Watched').locator('.ant-statistic-content-value')
    await expect(value).toBeVisible()
    expect(await value.innerText()).toBe('5') // read once — no count-up to wait for
  })

  test.describe('without reduced motion', () => {
    test.use({ reducedMotion: 'no-preference' })

    test('values count up to the exact final value', async ({ page }) => {
      await page.goto('/stats')
      await expect(
        tile(page, 'Episodes Watched').locator('.ant-statistic-content-value')
      ).toHaveText('50')
      await expect(tile(page, 'Shows Watched').locator('.ant-statistic-content-value')).toHaveText(
        '5'
      )
    })
  })

  test.describe('no rated shows, Default Dark', () => {
    test.use({
      theme: 'Default Dark',
      csv: csv(
        row({ id: 1, name: 'Alpha', rating: '', poster: '' }),
        row({ id: 2, name: 'Beta', rating: '', poster: '' })
      ),
    })

    test('Avg Rating keeps a tinted border and badge', async ({ page }) => {
      await page.goto('/stats')
      const avg = tile(page, 'Avg Rating')
      await expect(avg).toContainText('–')
      const { border, badge } = await avg.evaluate((el) => ({
        border: getComputedStyle(el).borderLeftColor,
        badge: getComputedStyle(el.querySelector('.ant-card-body > [aria-hidden="true"]')!)
          .backgroundColor,
      }))
      for (const c of [border, badge]) {
        expect(c).toMatch(/^rgba\(\d+, \d+, \d+, 0\.\d+\)$/)
      }
    })
  })
})
