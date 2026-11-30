import { test, expect, content, pickOption, row, seedSettings, selectById, showCardOrder, showCards, storedSettings, type Page } from './fixtures'
import { csv } from '../src/utils/parseSeriesCsv.fixture'

test('show card with unknown year / rating shows "–", no 0.0 or N/A', async ({ page }) => {
  await page.goto('/shows')
  const card = page.getByRole('button', { name: /Unknowny/ }).first()
  await expect(card).toContainText(/^\s*Unknowny\s*–\s*·/) // textContent: no spaces between elements
  await expect(card).not.toContainText(/\b0\.0\b/)
  await expect(card).not.toContainText('N/A')
})

test('search narrows the grid', async ({ page }) => {
  await page.goto('/shows')
  await expect(page.getByRole('button', { name: /Unknowny/ })).toBeVisible()
  await page.locator('#shows-search').fill('frac')
  await expect(content(page)).toContainText('1 of 6 shows')
  const cards = content(page).locator('[role=button][aria-label]')
  await expect(cards).toHaveCount(1)
  await expect(cards.first()).toHaveAttribute('aria-label', /Fraction/)
})

test('form fields have ids', async ({ page }) => {
  await page.goto('/shows')
  await page.locator('#shows-more-filters').click()
  for (const id of [
    '#theme-select', '#shows-search', '#shows-genre-filter', '#shows-status-filter', '#shows-progress-filter', '#shows-sort',
    '#shows-sort-dir', '#shows-view',
    '#shows-more-filters', '#shows-rating-filter', '#shows-year-filter', '#shows-language-filter', '#shows-network-filter', '#shows-genre-mode',
  ]) {
    await expect(page.locator(id), id).toHaveCount(1)
  }
})

test.describe('more filters', () => {
  // Ronin / Seoul / Mystery Box / Drama Club / Paris: languages ja / ko / en / en / fr, years
  // 1994–2020 (Mystery Box unknown, unrated too), networks with an "HBO" that only Mystery Box
  // has as a keyword / inside "HBO Max" (so a network link must not match it)
  test.use({
    csv: csv(
      row({ id: 1, name: 'Ronin', lang: 'ja', year: '1994', rating: '8.5', genres: 'Crime', networks: 'HBO', poster: '' }),
      row({ id: 2, name: 'Seoul', lang: 'ko', year: '1998', rating: '6.0', genres: 'Mystery', networks: 'AMC', poster: '' }),
      row({ id: 3, name: 'Mystery Box', lang: 'en', year: '', rating: '', genres: 'Crime,Mystery', networks: 'HBO Max', keywords: 'HBO', poster: '' }),
      row({ id: 4, name: 'Drama Club', lang: 'en', year: '2010', rating: '9.1', genres: 'Drama', networks: 'Netflix', poster: '' }),
      row({ id: 5, name: 'Paris', lang: 'fr', year: '2020', rating: '7.0', genres: 'Crime', networks: 'HBO,Netflix', poster: '' }),
    ),
  })

  const count = (page: Page, n: number) => expect(content(page)).toContainText(`${n} of 5 shows`)
  const card = (page: Page, name: string) => content(page).getByRole('button', { name, exact: true })
  const toggle = (page: Page) => page.locator('#shows-more-filters')
  const params = (page: Page) => new URL(page.url()).searchParams

  test('rating 8–10 excludes unknown ratings; the panel opens with the filter active', async ({ page }) => {
    await page.goto('/shows?rating=8-10')
    await count(page, 2)
    await expect(card(page, 'Ronin')).toBeVisible()
    await expect(card(page, 'Drama Club')).toBeVisible()
    await expect(card(page, 'Mystery Box')).toHaveCount(0)
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true')
    await expect(content(page)).toContainText('Rating: 8.0–10.0')
    await expect(content(page).locator('.ant-tag', { hasText: 'Rating 8.0–10.0' })).toBeVisible()
  })

  test('a narrowed year range excludes unknown years; the full range is dropped from the URL', async ({ page }) => {
    await page.goto('/shows?years=1990-1999')
    await count(page, 2)
    await expect(card(page, 'Mystery Box')).toHaveCount(0)

    await page.goto('/shows?years=1994-2020&genre=Crime')
    await expect(page).toHaveURL(/\/shows\?genre=Crime$/)
    await count(page, 3)
    await expect(card(page, 'Mystery Box')).toBeVisible()
    await expect(content(page).locator('.ant-tag', { hasText: 'Aired' })).toHaveCount(0)
  })

  test('the year slider commits from the keyboard', async ({ page }) => {
    await page.goto('/shows')
    await toggle(page).click()
    await page.getByRole('slider', { name: 'Earliest first-air year' }).focus()
    await page.keyboard.press('End')
    await expect(page).toHaveURL(/years=2020-2020/)
    await count(page, 1)
    await expect(card(page, 'Paris')).toBeVisible()
  })

  test('language: several values', async ({ page }) => {
    await page.goto('/shows')
    await toggle(page).click()
    await pickOption(page, 'shows-language-filter', 'Japanese')
    await pickOption(page, 'shows-language-filter', 'Korean')
    await count(page, 2)
    expect(params(page).getAll('lang')).toEqual(['ja', 'ko'])
  })

  test('network: exact network, not a keyword or a longer name', async ({ page }) => {
    await page.goto('/shows')
    await toggle(page).click()
    await pickOption(page, 'shows-network-filter', 'HBO')
    await count(page, 2)
    await expect(card(page, 'Ronin')).toBeVisible()
    await expect(card(page, 'Paris')).toBeVisible()
    await expect(card(page, 'Mystery Box')).toHaveCount(0)
  })

  test('genre match: All vs Any', async ({ page }) => {
    await page.goto('/shows?genre=Crime&genre=Mystery')
    await count(page, 1)
    await toggle(page).click()
    await page.locator('#shows-genre-mode').getByText('Any genre').click()
    await count(page, 4)
    expect(params(page).get('genreMode')).toBe('any')
  })

  test('collapsed panel: toggle shows the active count, the chip stays', async ({ page }) => {
    await page.goto('/shows?network=HBO')
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true')
    await toggle(page).click()
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('#shows-network-filter')).toHaveCount(0)
    await expect(toggle(page)).toHaveAccessibleName('More filters, 1 active')
    await expect(content(page).locator('.ant-tag', { hasText: 'HBO' })).toBeVisible()
  })

  test('a reversed range is dropped and the URL corrected', async ({ page }) => {
    await page.goto('/shows?rating=9-3&genre=Crime')
    await expect(page).toHaveURL(/\/shows\?genre=Crime$/)
    await count(page, 3)
  })

  test('URL round trip: a filtered view reloads the same', async ({ page }) => {
    await page.goto('/shows?years=1990-2015&lang=en&network=Netflix')
    await expect(page).toHaveURL(/years=1994-2015/) // clamped to the library's earliest year
    await count(page, 1)
    await page.reload()
    await count(page, 1)
    await expect(card(page, 'Drama Club')).toBeVisible()
    await expect(content(page)).toContainText('First aired: 1994–2015')
  })

  test('a Show Detail network link opens the network filter', async ({ page }) => {
    await page.goto('/shows/1')
    await page.getByRole('link', { name: 'Shows on network HBO' }).click()
    await expect(page).toHaveURL(/\/shows\?network=HBO$/)
    await count(page, 2)
    await expect(card(page, 'Mystery Box')).toHaveCount(0)
  })
})

test.describe('table view', () => {
  const table = (page: Page) => page.locator('#shows-table')
  const tableNames = (page: Page) => table(page).locator('tbody a').allTextContents()
  const showTable = async (page: Page) => {
    await page.locator('#shows-view').getByText('Table').click()
    await expect(table(page)).toBeVisible()
  }
  const header = (page: Page, name: string) => table(page).getByRole('columnheader', { name, exact: true })
  const tableRow = (page: Page, name: string) => table(page).locator('tbody tr', { has: page.getByRole('link', { name, exact: true }) })

  test('lists the same shows as the grid, in the same order', async ({ page }) => {
    await page.goto('/shows')
    await expect(showCards(page)).toHaveCount(6)
    const grid = await showCardOrder(page)
    await showTable(page)
    expect(await tableNames(page)).toEqual(grid)
    expect(grid[0]).toBe('Newbie') // most recently watched first
  })

  test('the view is saved and restored; an invalid saved view → grid', async ({ page }) => {
    await page.goto('/shows')
    await showTable(page)
    expect((await storedSettings(page))?.showsView).toBe('table')
    await page.reload()
    await expect(table(page)).toBeVisible()

    await seedSettings(page, { showsView: 'bogus' })
    await page.goto('/shows')
    await expect(showCards(page)).toHaveCount(6)
    await expect(table(page)).toHaveCount(0)
  })

  test('Year header twice → oldest first; the menu and URL agree', async ({ page }) => {
    await page.goto('/shows')
    await showTable(page)
    await header(page, 'Year').click()
    await expect(page).toHaveURL(/sort=firstAirYear$/)
    await header(page, 'Year').click()
    await expect(page).toHaveURL(/sort=firstAirYear&dir=asc$/)
    // Rows follow the deferred filters a beat after the URL
    await expect.poll(() => tableNames(page)).toEqual(['Finished', 'Alpha', 'Fraction', 'Huge', 'Newbie', 'Unknowny']) // unknown last
    await expect(selectById(page, 'shows-sort').locator('.ant-select-selection-item')).toHaveText('Year')
    await expect(page.locator('#shows-sort-dir')).toHaveAccessibleName('Sort direction: ascending')
  })

  test('rating ascending from the menu: lowest first, unknown last (grid too)', async ({ page }) => {
    await page.goto('/shows')
    await pickOption(page, 'shows-sort', 'Rating')
    await page.locator('#shows-sort-dir').click()
    await expect(page).toHaveURL(/sort=voteAverage&dir=asc$/)
    await expect.poll(() => showCardOrder(page)).toEqual(['Newbie', 'Fraction', 'Finished', 'Alpha', 'Huge', 'Unknowny'])
    await showTable(page)
    await expect.poll(() => tableNames(page)).toEqual(['Newbie', 'Fraction', 'Finished', 'Alpha', 'Huge', 'Unknowny'])
  })

  test('progress sort: completed first, not started last', async ({ page }) => {
    await page.goto('/shows?sort=progress')
    await showTable(page)
    await expect.poll(async () => (await tableNames(page))[0]).toBe('Finished')
    expect((await tableNames(page)).slice(-2)).toEqual(['Unknowny', 'Huge'])
  })

  test('unknown values show –; the name opens Show Detail', async ({ page }) => {
    await page.goto('/shows')
    await showTable(page)
    const cells = tableRow(page, 'Unknowny').locator('td')
    await expect(cells.nth(2)).toHaveText('–') // Year
    await expect(cells.nth(3)).toHaveText('–') // Rating
    await table(page).getByRole('link', { name: 'Alpha', exact: true }).click()
    await expect(page).toHaveURL(/\/shows\/1$/)
  })

  test.describe('at 375px', () => {
    test.use({ viewport: { width: 375, height: 800 } })

    test('the page never scrolls sideways; the table does', async ({ page }) => {
      await page.goto('/shows')
      await showTable(page)
      expect(await content(page).evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0)
      const inner = table(page).locator('.ant-table-content').first()
      expect(await inner.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true)
    })
  })
})


test.describe('grid keyboard navigation', () => {
  // 20 shows: at 1280px the grid has 6 columns → rows of 6, 6, 6, 2; more than one page size
  // option (12), so the pagination follows the grid
  test.use({
    csv: csv(...Array.from({ length: 20 }, (_, i) => row({ id: i + 1, name: `Show ${String(i + 1).padStart(2, '0')}` }))),
    viewport: { width: 1280, height: 800 },
  })

  const card = (page: Page, i: number) => page.locator(`#shows-grid [data-grid-index="${i}"]`)
  const focusedIndex = (page: Page) =>
    page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.gridIndex ?? null)
  // Focus the grid's Tab stop the way a keyboard user would: from the view switch
  const tabIntoGrid = async (page: Page) => {
    await page.locator('#shows-view').locator('input:checked').focus()
    for (let i = 0; i < 5 && (await focusedIndex(page)) == null; i++) await page.keyboard.press('Tab')
  }

  test('one Tab stop: Tab from the grid goes on to the pagination', async ({ page }) => {
    await page.goto('/shows')
    await expect(card(page, 19)).toBeVisible()
    expect(await page.locator('#shows-grid [tabindex="0"]').count()).toBe(1)
    await tabIntoGrid(page)
    expect(await focusedIndex(page)).toBe('0')
    await page.keyboard.press('Tab')
    expect(await focusedIndex(page)).toBeNull()
    expect(await page.evaluate(() => !!document.activeElement?.closest('.ant-pagination'))).toBe(true)
  })

  test('arrows move by card / row (6 columns), edges stop, Ctrl+End → last', async ({ page }) => {
    await page.goto('/shows')
    await tabIntoGrid(page)
    await page.keyboard.press('ArrowLeft')
    expect(await focusedIndex(page)).toBe('0')
    await page.keyboard.press('ArrowUp')
    expect(await focusedIndex(page)).toBe('0')
    await page.keyboard.press('ArrowRight')
    expect(await focusedIndex(page)).toBe('1')
    await page.keyboard.press('ArrowDown')
    expect(await focusedIndex(page)).toBe('7')
    await page.keyboard.press('End')
    expect(await focusedIndex(page)).toBe('11')
    await page.keyboard.press('Home')
    expect(await focusedIndex(page)).toBe('6')
    await page.keyboard.press('Control+End')
    expect(await focusedIndex(page)).toBe('19')
    await page.keyboard.press('ArrowDown')
    expect(await focusedIndex(page)).toBe('19')
    await page.keyboard.press('Control+Home')
    expect(await focusedIndex(page)).toBe('0')
    // The focused card is the one Tab stop
    await expect(card(page, 0)).toHaveAttribute('tabindex', '0')
    await expect(card(page, 1)).toHaveAttribute('tabindex', '-1')
  })

  test('Tab out and back returns to the 7th card', async ({ page }) => {
    await page.goto('/shows')
    await tabIntoGrid(page)
    await page.keyboard.press('ArrowDown')
    expect(await focusedIndex(page)).toBe('6')
    await page.keyboard.press('Tab')
    expect(await focusedIndex(page)).toBeNull()
    await page.keyboard.press('Shift+Tab')
    expect(await focusedIndex(page)).toBe('6')
  })

  test('a new list (sort) starts at the first card again', async ({ page }) => {
    await page.goto('/shows')
    await tabIntoGrid(page)
    await page.keyboard.press('ArrowDown')
    await expect(card(page, 6)).toHaveAttribute('tabindex', '0')
    await pickOption(page, 'shows-sort', 'Name')
    await expect(page).toHaveURL(/sort=name/)
    await expect(card(page, 0)).toHaveAttribute('tabindex', '0')
    expect(await page.locator('#shows-grid [tabindex="0"]').count()).toBe(1)
  })

  test('Enter opens the focused show', async ({ page }) => {
    await page.goto('/shows')
    await tabIntoGrid(page)
    await page.keyboard.press('ArrowRight')
    const name = await card(page, 1).getAttribute('aria-label')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/shows\/\d+$/)
    await expect(page.locator('.ant-layout-content h3').first()).toHaveText(name!)
  })

  test("handled keys don't scroll the page; app shortcuts still work from a card", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 500 })
    await page.goto('/shows')
    await tabIntoGrid(page)
    const top = await content(page).evaluate(el => el.scrollTop)
    await page.keyboard.press('ArrowUp') // edge: handled, nothing to move to
    await page.keyboard.press('ArrowLeft')
    expect(await content(page).evaluate(el => el.scrollTop)).toBe(top)
    expect(await focusedIndex(page)).toBe('0')
    await page.keyboard.press('g')
    await page.keyboard.press('t')
    await expect(page).toHaveURL(/\/stats$/)
  })

  test('the grid is a labelled group with a keyboard hint', async ({ page }) => {
    await page.goto('/shows')
    const grid = page.getByRole('group', { name: 'Shows' })
    await expect(grid).toHaveAttribute('aria-describedby', 'shows-grid-hint')
    await expect(page.locator('#shows-grid-hint')).toContainText('arrow keys')
  })
})
