import {
  test,
  expect,
  cardName,
  content,
  isMarkedNode,
  markNode,
  openSelect,
  pickOption,
  row,
  scrollContent,
  seedSettings,
  selectById,
  selectOptions,
  showCardOrder,
  showCards,
  showLinkNamed,
  shownTexts,
  storedSettings,
  type Page,
  stableTexts,
  type StableOptions,
} from './fixtures'
import { csv } from '../src/utils/parseSeriesCsv.fixture'

test('show card with unknown year / rating shows "–", no 0.0 or N/A', async ({ page }) => {
  await page.goto('/shows')
  const card = showLinkNamed(page, 'Unknowny').first()
  // textContent without the placeholder's aria-hidden initials: no spaces between elements
  await expect.poll(async () => (await shownTexts(card))[0]).toMatch(/^\s*Unknowny\s*–\s*·/)
  await expect(card).not.toContainText(/\b0\.0\b/)
  await expect(card).not.toContainText('N/A')
})

test('search narrows the grid', async ({ page }) => {
  await page.goto('/shows')
  await expect(showLinkNamed(page, 'Unknowny')).toBeVisible()
  await page.locator('#shows-search').fill('frac')
  await expect(content(page)).toContainText('1 of 6 shows')
  const cards = showCards(page)
  await expect(cards).toHaveCount(1)
  await expect(cards.first()).toHaveAttribute('aria-label', /Fraction/)
})

// TEST_CSV: every show is Drama + Ended (a status choice changes no count), so the progress filter
// narrows instead — Alpha, Fraction, Newbie are in progress
test('filter options show how many shows they match, given the other filters', async ({ page }) => {
  await page.goto('/shows')
  const dramaOption = selectOptions(page, /^Drama · /)
  await openSelect(page, 'shows-genre-filter')
  await expect(dramaOption).toHaveText('Drama · 6')
  await page.keyboard.press('Escape')
  await pickOption(page, 'shows-progress-filter', 'In progress')
  await openSelect(page, 'shows-genre-filter')
  await expect(dramaOption).toHaveText('Drama · 3')
})

test('form fields have ids', async ({ page }) => {
  await page.goto('/shows')
  await page.locator('#shows-more-filters').click()
  for (const id of [
    '#theme-select',
    '#shows-search',
    '#shows-genre-filter',
    '#shows-status-filter',
    '#shows-progress-filter',
    '#shows-sort',
    '#shows-sort-dir',
    '#shows-view',
    '#shows-more-filters',
    '#shows-rating-filter',
    '#shows-year-filter',
    '#shows-language-filter',
    '#shows-network-filter',
    '#shows-genre-mode',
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
      row({
        id: 1,
        name: 'Ronin',
        lang: 'ja',
        year: '1994',
        rating: '8.5',
        genres: 'Crime',
        networks: 'HBO',
        poster: '',
      }),
      row({
        id: 2,
        name: 'Seoul',
        lang: 'ko',
        year: '1998',
        rating: '6.0',
        genres: 'Mystery',
        networks: 'AMC',
        poster: '',
      }),
      row({
        id: 3,
        name: 'Mystery Box',
        lang: 'en',
        year: '',
        rating: '',
        genres: 'Crime,Mystery',
        networks: 'HBO Max',
        keywords: 'HBO',
        poster: '',
      }),
      row({
        id: 4,
        name: 'Drama Club',
        lang: 'en',
        year: '2010',
        rating: '9.1',
        genres: 'Drama',
        networks: 'Netflix',
        poster: '',
      }),
      row({
        id: 5,
        name: 'Paris',
        lang: 'fr',
        year: '2020',
        rating: '7.0',
        genres: 'Crime',
        networks: 'HBO,Netflix',
        poster: '',
      })
    ),
  })

  const count = (page: Page, n: number) => expect(content(page)).toContainText(`${n} of 5 shows`)
  const card = (page: Page, name: string) => showLinkNamed(content(page), name)
  const toggle = (page: Page) => page.locator('#shows-more-filters')
  const params = (page: Page) => new URL(page.url()).searchParams

  test('rating 8–10 excludes unknown ratings; the panel opens with the filter active', async ({
    page,
  }) => {
    await page.goto('/shows?rating=8-10')
    await count(page, 2)
    await expect(card(page, 'Ronin')).toBeVisible()
    await expect(card(page, 'Drama Club')).toBeVisible()
    await expect(card(page, 'Mystery Box')).toHaveCount(0)
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true')
    await expect(content(page)).toContainText('Rating: 8.0–10.0')
    await expect(content(page).locator('.ant-tag', { hasText: 'Rating 8.0–10.0' })).toBeVisible()
  })

  test('a narrowed year range excludes unknown years; the full range is dropped from the URL', async ({
    page,
  }) => {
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
  const tableNames = (page: Page, options?: StableOptions) =>
    stableTexts(table(page).locator('tbody a'), options)
  const showTable = async (page: Page) => {
    await page.locator('#shows-view').getByText('Table').click()
    await expect(table(page)).toBeVisible()
  }
  const header = (page: Page, name: string) =>
    table(page).getByRole('columnheader', { name, exact: true })
  const tableRow = (page: Page, name: string) =>
    table(page).locator('tbody tr', { has: page.getByRole('link', { name, exact: true }) })

  test('lists the same shows as the grid, in the same order', async ({ page }) => {
    await page.goto('/shows')
    await expect(showCards(page)).toHaveCount(6)
    const grid = await showCardOrder(page)
    await showTable(page)
    expect(await tableNames(page)).toEqual(grid)
    expect(grid[0]).toBe('Newbie') // most recently watched first
  })

  test('the view is saved and restored; an invalid saved view → grid', async ({ page }) => {
    // ~24 s in a full parallel run (2026-12-04) against the 30 s limit
    test.slow()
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
    await expect
      .poll(() => tableNames(page, { once: true }))
      .toEqual(['Finished', 'Alpha', 'Fraction', 'Huge', 'Newbie', 'Unknowny']) // unknown last
    await expect(selectById(page, 'shows-sort').locator('.ant-select-selection-item')).toHaveText(
      'Year'
    )
    await expect(page.locator('#shows-sort-dir')).toHaveAccessibleName('Sort direction: ascending')
  })

  test('rating ascending from the menu: lowest first, unknown last (grid too)', async ({
    page,
  }) => {
    await page.goto('/shows')
    await pickOption(page, 'shows-sort', 'Rating')
    await page.locator('#shows-sort-dir').click()
    await expect(page).toHaveURL(/sort=voteAverage&dir=asc$/)
    await expect
      .poll(() => showCardOrder(page, { once: true }))
      .toEqual(['Newbie', 'Fraction', 'Finished', 'Alpha', 'Huge', 'Unknowny'])
    await showTable(page)
    await expect
      .poll(() => tableNames(page, { once: true }))
      .toEqual(['Newbie', 'Fraction', 'Finished', 'Alpha', 'Huge', 'Unknowny'])
  })

  test('progress sort: completed first, not started last', async ({ page }) => {
    await page.goto('/shows?sort=progress')
    await showTable(page)
    await expect.poll(async () => (await tableNames(page, { once: true }))[0]).toBe('Finished')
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
      expect(
        await content(page).evaluate((el) => el.scrollWidth - el.clientWidth)
      ).toBeLessThanOrEqual(0)
      const inner = table(page).locator('.ant-table-content').first()
      expect(await inner.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
    })
  })
})

test.describe('grid keyboard navigation', () => {
  // 20 shows: at 1280px the grid has 6 columns → rows of 6, 6, 6, 2; more than one page size
  // option (12), so the pagination follows the grid
  test.use({
    csv: csv(
      ...Array.from({ length: 20 }, (_, i) =>
        row({ id: i + 1, name: `Show ${String(i + 1).padStart(2, '0')}` })
      )
    ),
    viewport: { width: 1280, height: 800 },
  })

  const card = (page: Page, i: number) => page.locator(`#shows-grid [data-grid-index="${i}"]`)
  const focusedIndex = (page: Page) =>
    page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.gridIndex ?? null)
  // Focus the grid's Tab stop the way a keyboard user would: from the view switch
  const tabIntoGrid = async (page: Page) => {
    await page.locator('#shows-view').locator('input:checked').focus()
    for (let i = 0; i < 5 && (await focusedIndex(page)) == null; i++)
      await page.keyboard.press('Tab')
  }

  test('one Tab stop: Tab from the grid goes on to the pagination', async ({ page }) => {
    await page.goto('/shows')
    await expect(card(page, 19)).toBeVisible()
    expect(await page.locator('#shows-grid [tabindex="0"]').count()).toBe(1)
    await tabIntoGrid(page)
    expect(await focusedIndex(page)).toBe('0')
    await page.keyboard.press('Tab')
    expect(await focusedIndex(page)).toBeNull()
    expect(await page.evaluate(() => !!document.activeElement?.closest('.ant-pagination'))).toBe(
      true
    )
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
    const name = cardName(await card(page, 1).getAttribute('aria-label'))
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/shows\/\d+$/)
    await expect(page.locator('.ant-layout-content h3').first()).toHaveText(name!)
  })

  test("handled keys don't scroll the page; app shortcuts still work from a card", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 500 })
    await page.goto('/shows')
    await tabIntoGrid(page)
    const top = await content(page).evaluate((el) => el.scrollTop)
    await page.keyboard.press('ArrowUp') // edge: handled, nothing to move to
    await page.keyboard.press('ArrowLeft')
    expect(await content(page).evaluate((el) => el.scrollTop)).toBe(top)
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

test.describe('show cards', () => {
  test('a card is a link to its show, named with year / rating / progress', async ({ page }) => {
    await page.goto('/shows')
    const alpha = showLinkNamed(page, 'Alpha')
    await expect(alpha).toHaveAttribute('href', '/shows/1')
    await expect(alpha).toHaveAccessibleName('Alpha, 2015, rated 8.5, 10 of 30 episodes watched')
    // Unknown year / rating left out
    await expect(showLinkNamed(page, 'Unknowny')).toHaveAccessibleName(
      /^Unknowny, 0 of 30 episodes watched$/
    )
  })

  test('Ctrl-click opens the show in a new tab; this tab stays on Shows', async ({
    page,
    context,
  }) => {
    await page.goto('/shows')
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      showLinkNamed(page, 'Alpha').click({
        modifiers: [process.platform === 'darwin' ? 'Meta' : 'Control'],
      }),
    ])
    await popup.waitForLoadState()
    expect(new URL(popup.url()).pathname).toBe('/shows/1')
    await expect(page).toHaveURL(/\/shows$/)
    await popup.close()
  })

  test('progress: "w / t eps", a bar, Completed mark only when finished', async ({ page }) => {
    await page.goto('/shows')
    const finished = showLinkNamed(page, 'Finished')
    await expect(finished.locator('.show-card-meta')).toHaveText('2010 · 30 / 30 eps')
    await expect(finished.locator('.show-card-completed')).toHaveText('Completed')
    await expect(finished.locator('.show-card-progress > div')).toHaveAttribute(
      'style',
      /width: 100%/
    )
    const newbie = showLinkNamed(page, 'Newbie')
    await expect(newbie.locator('.show-card-meta')).toHaveText('2024 · 20 / 40 eps')
    await expect(newbie.locator('.show-card-completed')).toHaveCount(0)
    await expect(newbie.locator('.show-card-progress > div')).toHaveAttribute('style', /width: 50%/)
  })

  test('hover (mouse) shows a preview with the overview', async ({ page }) => {
    await page.goto('/shows')
    await showLinkNamed(page, 'Alpha').hover()
    const preview = page.locator('.ant-popover:visible')
    await expect(preview).toContainText('An overview')
    await expect(preview).toContainText('Ended')
    await page.mouse.move(0, 0)
    await expect(preview).toHaveCount(0)
  })

  test.describe('touch', () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } })

    test('a tap opens the show, no preview', async ({ page }) => {
      await page.goto('/shows')
      await showLinkNamed(page, 'Alpha').tap()
      await expect(page).toHaveURL(/\/shows\/1$/)
      await expect(page.locator('.ant-popover:visible')).toHaveCount(0)
    })
  })

  test.describe('poster sizes', () => {
    const TMDB = 'https://image.tmdb.org/t/p/w500/poster.png'
    test.use({
      csv: csv(
        row({ id: 1, name: 'Tmdb', poster: TMDB }),
        // `original` is TMDB but has no sized renditions (any other host never loads: allow-list)
        row({ id: 2, name: 'Original', poster: 'https://image.tmdb.org/t/p/original/poster.png' })
      ),
    })

    test('TMDB sized posters offer smaller renditions; original unchanged', async ({ page }) => {
      const png = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        'base64'
      )
      await page.route('https://image.tmdb.org/**', (r) =>
        r.fulfill({ status: 200, contentType: 'image/png', body: png })
      )
      await page.goto('/shows')
      const tmdb = showLinkNamed(page, 'Tmdb').locator('img')
      await expect(tmdb).toHaveAttribute('src', TMDB)
      await expect(tmdb).toHaveAttribute('srcset', /\/w92\/poster\.png 92w/)
      await expect(tmdb).toHaveAttribute('sizes', /calc\(min\(100vw, 1600px\) \/ \d+\)/)
      const other = showLinkNamed(page, 'Original').locator('img')
      await expect(other).toHaveCount(1)
      expect(await other.getAttribute('srcset')).toBeNull()
    })
  })
})

test.describe('search suggestions', () => {
  const option = (page: Page, text: string) =>
    page.locator('.ant-select-dropdown:visible .ant-select-item-option', { hasText: text })

  test('picking a show name fills the search and filters', async ({ page }) => {
    await page.goto('/shows')
    await page.locator('#shows-search').click()
    await page.keyboard.type('alp')
    await expect(page.locator('.ant-select-dropdown:visible')).toContainText('Shows')
    await option(page, 'Alpha').click()
    await expect(page.locator('#shows-search')).toHaveValue('Alpha')
    await expect(content(page)).toContainText('1 of 6 shows')
    await expect(page).toHaveURL(/[?&]q=Alpha(&|$)/)
  })

  test('picking a creator fills the search', async ({ page }) => {
    await page.goto('/shows')
    await page.locator('#shows-search').click()
    await page.keyboard.type('some')
    await expect(page.locator('.ant-select-dropdown:visible')).toContainText('Creators')
    await option(page, 'Someone').click()
    await expect(page.locator('#shows-search')).toHaveValue('Someone')
  })

  // v0.4.129
  test('a typo offers "Did you mean …?"; ↓ + Enter opens the show', async ({ page }) => {
    await page.goto('/shows')
    await page.locator('#shows-search').click()
    await page.keyboard.type('fractoin')
    await expect(option(page, 'Did you mean Fraction?')).toBeVisible()
    // The only option; AutoComplete has none active until an arrow key picks it
    await expect(page.locator('.ant-select-dropdown:visible .ant-select-item-option')).toHaveCount(
      1
    )
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/shows\/3$/)
  })

  test('clicking "Did you mean …?" opens the show', async ({ page }) => {
    await page.goto('/shows')
    await page.locator('#shows-search').click()
    await page.keyboard.type('fractoin')
    await page.getByRole('link', { name: 'Did you mean Fraction?' }).click()
    await expect(page).toHaveURL(/\/shows\/3$/)
  })

  test('an exact name match offers no "Did you mean"', async ({ page }) => {
    await page.goto('/shows')
    await page.locator('#shows-search').click()
    await page.keyboard.type('fract')
    await expect(page.locator('.ant-select-dropdown:visible')).toContainText('Shows')
    await expect(page.locator('.ant-select-dropdown:visible')).not.toContainText('Did you mean')
  })

  test('typing on without picking keeps exactly the typed text', async ({ page }) => {
    await page.goto('/shows')
    await page.locator('#shows-search').click()
    await page.keyboard.type('fraction')
    await expect(page.locator('#shows-search')).toHaveValue('fraction')
    await expect(content(page)).toContainText('1 of 6 shows')
  })
})

test.describe('close-match search', () => {
  const notice = (page: Page) => page.locator('#shows-close-matches')

  test('a typo finds the show under a "close matches" notice; fixing it removes the notice', async ({
    page,
  }) => {
    await page.goto('/shows')
    await page.locator('#shows-search').click()
    await page.keyboard.type('fracton')
    await expect(notice(page)).toHaveText('No exact matches for “fracton” — showing close matches')
    await expect(page.locator('#shows-result-count')).toHaveText('1 close match')
    await expect.poll(() => showCardOrder(page, { once: true })).toEqual(['Fraction'])
    await page.locator('#shows-search').fill('fraction')
    await expect(page.locator('#shows-result-count')).toHaveText('1 of 6 shows')
    await expect(notice(page)).toHaveCount(0)
  })

  test('other filters still apply: a typo outside the genre shows the empty state', async ({
    page,
  }) => {
    await page.goto(`/shows?genre=${encodeURIComponent('Sci-Fi & Fantasy')}&q=fracton`)
    await expect(content(page)).toContainText('No shows match your filters')
    await expect(notice(page)).toHaveCount(0)
  })
})

test.describe('phone filters', () => {
  test.use({ viewport: { width: 375, height: 800 } })

  test('search + Filters button; the first card is in the first screen', async ({ page }) => {
    await page.goto('/shows')
    await expect(page.locator('#shows-filters-button')).toBeVisible()
    await expect(page.locator('#shows-genre-filter')).toHaveCount(0)
    await expect(showCards(page).first()).toBeInViewport()
  })

  test('Drama in the drawer → "Filters (1)" + a Drama chip', async ({ page }) => {
    await page.goto('/shows')
    await page.locator('#shows-filters-button').click()
    await expect(page.locator('.ant-drawer-open')).toBeVisible()
    await pickOption(page, 'shows-genre-filter', 'Drama')
    await page
      .locator('.ant-drawer-open')
      .getByRole('button', { name: /^Show \d+ shows?$/ })
      .click()
    await expect(page.locator('#shows-filters-button')).toHaveText(/Filters \(1\)/)
    await expect(
      content(page).locator('.ant-tag', {
        has: page.locator('.ant-tag-close-icon'),
        hasText: 'Drama',
      })
    ).toBeVisible()
    await expect(page).toHaveURL(/[?&]genre=Drama/)
  })
})

test('desktop keeps the full filter row (no Filters button)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/shows')
  await expect(page.locator('#shows-genre-filter')).toBeVisible()
  await expect(page.locator('#shows-filters-button')).toHaveCount(0)
  await expect(page.locator('#shows-result-count')).toHaveAttribute('aria-live', 'polite')
})

test.describe('saved views', () => {
  const views = (page: Page) => page.locator('#shows-saved-views')
  // Missing fields fall back to defaults (parseFilters)
  const TO_START = { genres: ['Drama'], progress: 'notStarted' }

  test('save the current view under a name; it survives a reload', async ({ page }) => {
    await page.goto('/shows?genre=Drama&progress=notStarted')
    await expect(content(page)).toContainText('2 of 6 shows')
    await page.locator('#shows-save-view').click()
    const name = page.locator('#shows-view-name')
    await expect(name).toHaveValue('Drama, Not started')
    await name.fill('To start')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(views(page).getByRole('button', { name: 'To start', exact: true })).toBeVisible()
    await page.reload()
    await expect(views(page).getByRole('button', { name: 'To start', exact: true })).toBeVisible()
    const saved = (await storedSettings(page))?.filterPresets as { name: string }[]
    expect(saved.map((v) => v.name)).toEqual(['To start'])
  })

  test('applying a view filters (new history entry); Back returns', async ({ page }) => {
    await seedSettings(page, { filterPresets: [{ name: 'To start', filters: TO_START }] })
    await page.goto('/shows')
    await expect(content(page)).toContainText('6 of 6 shows')
    await views(page).getByRole('button', { name: 'To start', exact: true }).click()
    await expect(page).toHaveURL(/\/shows\?genre=Drama&progress=notStarted$/)
    await expect(content(page)).toContainText('2 of 6 shows')
    await page.goBack()
    await expect(content(page)).toContainText('6 of 6 shows')
  })

  test('delete with confirmation; gone after a reload', async ({ page }) => {
    // Timed out twice under parallel load (2026-12-04, 2026-12-05; ~18 s in a full run): two page
    // loads, like its slow siblings
    test.slow()
    await seedSettings(page, { filterPresets: [{ name: 'To start', filters: TO_START }] })
    await page.goto('/shows')
    await views(page).getByRole('button', { name: 'Delete view To start' }).click()
    await page.locator('.ant-popconfirm').getByRole('button', { name: 'Delete' }).click()
    await expect(views(page)).toHaveCount(0)
    await page.reload()
    await expect(content(page)).toContainText('6 of 6 shows')
    await expect(views(page)).toHaveCount(0)
  })

  test('a corrupt stored value is ignored; ?reset clears saved views', async ({ page }) => {
    // ~26 s in a full parallel run (2026-12-04) against the 30 s limit
    test.slow()
    await seedSettings(page, { filterPresets: 'nope' })
    await page.goto('/shows')
    await expect(content(page)).toContainText('6 of 6 shows')
    await expect(views(page)).toHaveCount(0)

    await seedSettings(page, { filterPresets: [{ name: 'To start', filters: TO_START }] })
    await page.goto('/shows?reset')
    await expect(content(page)).toContainText('6 of 6 shows')
    await expect(views(page)).toHaveCount(0)
  })
})

test.describe('show all (size=all)', () => {
  const pad3 = (n: number) => String(n).padStart(3, '0')
  test.use({
    viewport: { width: 1280, height: 900 },
    csv: csv(
      ...Array.from({ length: 300 }, (_, i) =>
        row({ id: i + 1, name: `Show ${pad3(i + 1)}`, poster: '' })
      )
    ),
  })
  const grid = (page: Page) => page.locator('#shows-grid')

  test('picking All: size=all, no page, only nearby cards rendered, the end reachable by scrolling', async ({
    page,
  }) => {
    await page.goto('/shows?page=2')
    await pickOption(page, 'shows-page-size', 'All')
    await expect(page).toHaveURL(/\/shows\?size=all$/)
    await expect(content(page)).toContainText('300 of 300 shows')
    await expect(showCards(page).first()).toBeVisible()
    expect(await showCards(page).count()).toBeLessThan(300)
    // recentFirst: the last card is the first CSV row. Scroll to the end until it's rendered (the
    // measured row height can still settle after the first scroll, which changes the full height)
    await expect
      .poll(async () => {
        await scrollContent(page, 1e7)
        return showLinkNamed(page, 'Show 001').count()
      })
      .toBe(1)
    await expect(showLinkNamed(page, 'Show 001')).toBeInViewport()
  })

  test('Ctrl+End from the first card focuses the last card', async ({ page }) => {
    await page.goto('/shows?size=all')
    const first = grid(page).locator('[data-grid-index="0"]')
    await first.focus()
    await page.keyboard.press('Control+End')
    await expect(grid(page).locator('[data-grid-index="299"]')).toBeFocused()
    await expect(grid(page).locator('[data-grid-index="299"]')).toBeInViewport()
  })

  test('Tab back into the grid returns to the last-focused card even after it scrolled out of the rendered rows', async ({
    page,
  }) => {
    await page.goto('/shows?size=all')
    const card = (i: number) => grid(page).locator(`[data-grid-index="${i}"]`)
    await card(0).focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight') // card 2 is the remembered one
    await expect(card(2)).toBeFocused()
    // Mouse-scroll far down: card 2 leaves the rendered rows
    await scrollContent(page, 20_000)
    await expect(card(2)).toHaveCount(0)
    // Out of the grid and back in with the keyboard
    await page.locator('#shows-page-size').focus()
    await page.keyboard.press('Shift+Tab')
    await expect(card(2)).toBeFocused()
  })

  test('show → Back keeps the scroll position', async ({ page }) => {
    await page.goto('/shows?size=all')
    await expect(showCards(page).first()).toBeVisible()
    await scrollContent(page, 6000)
    await expect.poll(() => content(page).evaluate((el) => el.scrollTop)).toBe(6000)
    const card = showCards(page).nth(4)
    await card.dispatchEvent('click')
    await expect(page).toHaveURL(/\/shows\/\d+$/)
    await page.goBack()
    await expect.poll(() => content(page).evaluate((el) => el.scrollTop)).toBe(6000)
    // The window follows the restored scroll: some rendered card is on screen (the first rendered
    // one is in the overscan above it)
    await expect
      .poll(() =>
        content(page).evaluate((el) => {
          const box = el.getBoundingClientRect()
          return [...el.querySelectorAll('[data-grid-index]')].some((c) => {
            const r = c.getBoundingClientRect()
            return r.bottom > box.top && r.top < box.bottom
          })
        })
      )
      .toBe(true)
  })

  // keep-list-alive (0.4.215, 0.4.218): Back shows the very same list (kept behind Show Detail, no
  // remount — the first time too) at its scroll position, also after `]` to another show
  test('Back from a show shows the kept list as it was; ] then Back twice', async ({ page }) => {
    await page.goto('/shows?size=all')
    await expect(showCards(page).first()).toBeVisible()
    const field = page.locator('#shows-search')
    await expect(field).toBeVisible()
    await markNode(field)
    await scrollContent(page, 3000)
    await expect.poll(() => content(page).evaluate((el) => el.scrollTop)).toBe(3000)
    await showCards(page).nth(4).dispatchEvent('click')
    await expect(page).toHaveURL(/\/shows\/\d+$/)
    const first = page.url()
    // Show Detail's `[` / `]` work once its watch-order nav is up (the URL changes first)
    await expect(page.getByRole('link', { name: /Watched after/ })).toBeVisible()
    await page.keyboard.press(']')
    await expect.poll(() => page.url()).not.toBe(first)
    await page.goBack()
    await expect(page).toHaveURL(first)
    await page.goBack()
    await expect(page).toHaveURL(/\/shows\?size=all$/)
    await expect(field).toBeVisible()
    expect(await isMarkedNode(field)).toBe(true)
    await expect.poll(() => content(page).evaluate((el) => el.scrollTop)).toBe(3000)
  })
})
