import {
  test,
  expect,
  continueSection,
  content,
  pickOption,
  showCards,
  showLinkNamed,
  type Page,
  stableBox,
  showCardOrder,
} from './fixtures'
import { PERSONAL_KEY } from '../src/utils/settings'

// Personal data: favorite / own rating / dropped / notes on Show Detail, marks on Shows, the Mine
// filter, dropped shows leaving the Dashboard's to-watch lists, export / import, cross-tab sync.
// TEST_CSV: Alpha (id 1) and Fraction (id 3) are in progress.

const favorite = (page: Page) => page.locator('#personal-favorite')

test('favorite + 4 stars on Show Detail: saved, shown on cards, filterable', async ({ page }) => {
  // ~27 s in a full parallel run (2026-12-04) against the 30 s limit
  test.slow()
  await page.goto('/shows/1')
  await favorite(page).click()
  await expect(favorite(page)).toHaveAttribute('aria-pressed', 'true')
  // 4th star, full: its right edge (the left half — a separate element on top — would be 3.5)
  const star = page.locator('#personal-rating li').nth(3)
  const box = await stableBox(star)
  await star.click({ position: { x: box.width - 2, y: box.height / 2 } })
  await expect(page.locator('#personal-rating-compare')).toHaveText('You 8 · TMDB 8.5')

  await page.reload()
  await expect(favorite(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#personal-rating-compare')).toHaveText('You 8 · TMDB 8.5')

  await page.goto('/shows')
  const alpha = showLinkNamed(page, 'Alpha')
  await expect(alpha).toHaveAttribute('aria-label', /, favorite$/)
  await expect(alpha.locator('.show-card-favorite')).toBeVisible()

  await page.locator('#shows-more-filters').click()
  await pickOption(page, 'shows-mine-filter', 'Favorites')
  await expect(page).toHaveURL(/mine=favorites/)
  await expect(showCards(page)).toHaveCount(1)
  await pickOption(page, 'shows-mine-filter', 'Rated by me')
  await expect(page).toHaveURL(/mine=rated/)
  await expect(showCards(page)).toHaveCount(1)
})

test('dropping an in-progress show removes it from Continue Watching; the In progress filter still lists it', async ({
  page,
}) => {
  // ~34 s in a full parallel run (2026-12-04) against the 30 s limit
  test.slow()
  await page.goto('/')
  await expect(continueSection(page)).toContainText('Alpha')
  await page.goto('/shows/1')
  await page.locator('#personal-dropped').click()
  await page.goto('/')
  await expect(continueSection(page)).toBeVisible()
  await expect(continueSection(page)).not.toContainText('Alpha')
  await page.goto('/shows?progress=inProgress')
  await expect(showLinkNamed(page, 'Alpha')).toHaveAttribute('aria-label', /dropped/)
  await expect(showLinkNamed(page, 'Alpha').locator('.show-card-dropped')).toBeVisible()
})

test('notes typed and left at once are kept; ?reset keeps personal data', async ({ page }) => {
  // ~27 s in a full parallel run (2026-12-04) against the 30 s limit
  test.slow()
  await page.goto('/shows/1')
  await page.locator('#personal-notes').fill('Wait for season 3')
  // A full navigation before the save delay: the pending note is flushed on pagehide
  await page.goto('/shows/3')
  await page.goto('/shows/1')
  await expect(page.locator('#personal-notes')).toHaveValue('Wait for season 3')

  await page.locator('#personal-favorite').click()
  await page.goto('/shows/1?reset')
  await expect(page.locator('#personal-notes')).toHaveValue('Wait for season 3')
  await expect(favorite(page)).toHaveAttribute('aria-pressed', 'true')
})

test('export → delete → import restores; a wrong file is refused', async ({ page }) => {
  await page.goto('/shows/1')
  await favorite(page).click()
  await page.locator('#personal-notes').fill('mine')
  await page.locator('#data-source').click()
  const download = page.waitForEvent('download')
  await page.locator('#personal-export').click()
  const file = await (await download).path()
  expect((await download).suggestedFilename()).toMatch(/^tv-notes-\d{4}-\d{2}-\d{2}\.json$/)

  await page.locator('#personal-delete').click()
  await page.locator('#personal-delete-confirm').click()
  await expect(favorite(page)).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('#personal-notes')).toHaveValue('')

  await page.locator('#personal-import-file').setInputFiles(file)
  await expect(page.getByText(/Imported .*: 1 added, 0 updated/)).toBeVisible()
  await expect(favorite(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#personal-notes')).toHaveValue('mine')

  await page.locator('#personal-import-file').setInputFiles({
    name: 'other.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"app":"x"}'),
  })
  await expect(
    page.getByText(/Couldn't import other\.json: it is not a TV Dashboard notes export/)
  ).toBeVisible()
})

test('another tab sees a favorite without reloading', async ({ page, newTab }) => {
  await page.goto('/shows')
  await expect(showCards(page)).toHaveCount(6)
  const other = await newTab()
  await other.goto('/shows/1')
  await other.locator('#personal-favorite').click()
  await expect(showLinkNamed(page, 'Alpha').locator('.show-card-favorite')).toBeVisible()
  expect(await page.evaluate((k) => localStorage.getItem(k), PERSONAL_KEY)).toContain(
    '"favorite":true'
  )
  await expect(content(page)).toBeVisible()
})

test.describe('your ratings', () => {
  // Rate on Show Detail: n full stars (right edge of the nth star)
  async function rate(page: Page, tvId: number, stars: number) {
    await page.goto(`/shows/${tvId}`)
    const star = page.locator('#personal-rating li').nth(stars - 1)
    const box = await stableBox(star)
    await star.click({ position: { x: box.width - 2, y: box.height / 2 } })
    await expect(page.locator('#personal-rating-compare')).toContainText(`You ${stars * 2}`)
  }

  test('sort by My rating (unrated last) + table column; Statistics compares with TMDB', async ({
    page,
  }) => {
    // Measured 2026-12-04: ~20 s alone (3 Show Detail visits + Shows + Statistics) against the 30 s
    // limit; timed out every time with 3 parallel copies
    test.slow()
    await rate(page, 3, 2) // Fraction: you 4, TMDB 7.0
    await rate(page, 1, 5) // Alpha: you 10, TMDB 8.5
    await rate(page, 5, 3) // Newbie: you 6, TMDB 6.0

    await page.goto('/shows?sort=myRating')
    await expect(showCards(page)).toHaveCount(6)
    const names = await showCardOrder(page)
    expect(names.slice(0, 3)).toEqual(['Alpha', 'Newbie', 'Fraction'])
    expect(names).toHaveLength(6)

    await page.locator('#shows-view').getByText('Table').click()
    await expect(page.locator('#shows-table')).toContainText('My rating')

    await page.goto('/stats?tab=ratings')
    const list = page.locator('#disagreement-list li')
    // Newbie (6 vs 6.0) agrees with TMDB: not a disagreement
    await expect(list).toHaveCount(2)
    await expect(page.locator('#disagreement-list')).not.toContainText('Newbie')
    await expect(list.first()).toContainText('Fraction')
    await expect(list.first()).toContainText('−3.0')
    await list.first().getByRole('link').click()
    await expect(page).toHaveURL(/\/shows\/3$/)
  })
})

test.describe('favorites on the Dashboard', () => {
  const favoriteOn = async (page: Page, tvId: number) => {
    await page.goto(`/shows/${tvId}`)
    await page.locator('#personal-favorite').click()
    await expect(page.locator('#personal-favorite')).toHaveAttribute('aria-pressed', 'true')
  }
  const section = (page: Page) => page.locator('#dashboard-section-favorites')

  test('no favorites → no section; two → listed most recent first, View all → ?mine=favorites', async ({
    page,
  }) => {
    // ~24 s in a full parallel run (2026-12-04) against the 30 s limit
    test.slow()
    await page.goto('/')
    await expect(page.getByText('Highlights')).toBeVisible()
    await expect(section(page)).toHaveCount(0)

    await favoriteOn(page, 1) // Alpha (first CSV row)
    await favoriteOn(page, 5) // Newbie (later row → watched more recently)
    await page.goto('/')
    const rows = section(page).getByRole('link')
    await expect(rows).toHaveCount(2)
    await expect(rows.first()).toHaveAttribute('aria-label', /^Newbie/)
    await section(page).getByRole('button', { name: 'View all' }).click()
    await expect(page).toHaveURL(/\/shows\?mine=favorites$/)
    await expect(showCards(page)).toHaveCount(2)
  })

  test('picker: Favorites only suggests the in-progress favorite; no toggle without favorites', async ({
    page,
  }) => {
    // ~22 s in a full parallel run (2026-12-04) against the 30 s limit
    test.slow()
    await page.goto('/')
    await page.locator('#open-watch-picker').click()
    await expect(page.locator('#picker-suggestion')).toBeVisible()
    await expect(page.locator('#picker-favorites')).toHaveCount(0)
    await page.keyboard.press('Escape')

    await favoriteOn(page, 3) // Fraction, in progress
    await page.goto('/')
    await page.locator('#open-watch-picker').click()
    await page.locator('#picker-favorites').click()
    await expect(page.locator('#picker-favorites')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#picker-suggestion h4')).toContainText('Fraction')
    await expect(page.locator('#picker-again')).toBeDisabled()
    await expect(page.locator('#picker-open')).toHaveAttribute('aria-label', /favorite/)
  })
})

test.describe('notes in IndexedDB', () => {
  test('old-format notes are moved: shown, exported, and gone from localStorage', async ({
    page,
  }) => {
    // ~20 s in a full parallel run (2026-12-04) against the 30 s limit
    test.slow()
    await page.goto('/')
    await page.evaluate(
      (k) =>
        localStorage.setItem(
          k,
          JSON.stringify({ '1': { favorite: true, notes: 'from 0.4.71', updatedAt: 5 } })
        ),
      PERSONAL_KEY
    )
    await page.goto('/shows/1')
    await expect(page.locator('#personal-notes')).toHaveValue('from 0.4.71')
    await expect(page.locator('#personal-favorite')).toHaveAttribute('aria-pressed', 'true')
    await expect
      .poll(() => page.evaluate((k) => localStorage.getItem(k), PERSONAL_KEY))
      .not.toContain('from 0.4.71')
    // Still there after a reload (now from IndexedDB) and after ?reset
    await page.goto('/shows/1?reset')
    await expect(page.locator('#personal-notes')).toHaveValue('from 0.4.71')
  })

  test('another tab sees a note change without reloading', async ({ page, newTab }) => {
    await page.goto('/shows/1')
    await expect(page.locator('#personal-notes')).toBeEnabled()
    const other = await newTab()
    await other.goto('/shows/1')
    await other.locator('#personal-notes').fill('typed in B')
    await expect(page.locator('#personal-notes')).toHaveValue('typed in B')
  })
})
