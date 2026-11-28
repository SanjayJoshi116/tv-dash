import { test, expect, content, fallbackIcon, row, type Page } from './fixtures'
import { csv } from '../src/utils/parseSeriesCsv.fixture'

test.describe('CSV warning banner', () => {
  test('lists skipped rows by record number and can be dismissed', async ({ page }) => {
    await page.goto('/')
    const banner = page.locator('.ant-alert-warning')
    await expect(banner).toContainText('3 rows in tv_series.csv skipped')
    await expect(banner).toContainText(/record \d/)
    await expect(banner).not.toContainText(/line \d/)
    await expect(banner).toContainText('duplicate TV ID 1')
    await expect(banner).toContainText('invalid TV ID')
    await banner.locator('.ant-alert-close-icon').click()
    await expect(banner).toHaveCount(0)
  })
})

test.describe('Dashboard highlights', () => {
  test('pick the right shows, with poster fallback for a broken URL', async ({ page }) => {
    await page.goto('/')
    const most = page.getByRole('button', { name: 'Most Watched: Newbie' })
    const top = page.getByRole('button', { name: 'Top Rated: Huge' })
    const newest = page.getByRole('button', { name: 'Newest Release: Newbie' })
    await expect(most).toBeVisible()
    await expect(top).toContainText('9.1 rating')
    await expect(newest).toContainText('2024')
    await expect(fallbackIcon(top)).toHaveCount(1) // broken poster
    await expect(top.locator('img')).toHaveCount(0)
    await expect(most.locator('img')).toHaveCount(1) // good poster
    await expect(top).toHaveAttribute('tabindex', '0')
  })

  test('navigate on click, Enter and Space', async ({ page }) => {
    await page.goto('/')
    // The URL changes before the lazy page commits (transition) — wait for the page title too,
    // or goBack() races the pending Show Detail render, which then steals focus from the card
    await page.getByRole('button', { name: 'Top Rated: Huge' }).click()
    await expect(page).toHaveURL(/\/shows\/4$/)
    await expect(page).toHaveTitle(/^Huge · /)

    await page.goBack() // SPA history — no app reload / CSV re-fetch
    await expect(page).toHaveTitle(/^Dashboard · /)
    await page.getByRole('button', { name: 'Most Watched: Newbie' }).focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/shows\/5$/)
    await expect(page).toHaveTitle(/^Newbie · /)

    await page.goBack()
    await expect(page).toHaveTitle(/^Dashboard · /)
    await page.getByRole('button', { name: 'Newest Release: Newbie' }).focus()
    await page.keyboard.press(' ')
    await expect(page).toHaveURL(/\/shows\/5$/)
    await expect(page).toHaveTitle(/^Newbie · /)
  })
})

test('Not Started list: unknowns show "–", rated shows first, no N/A', async ({ page }) => {
  await page.goto('/')
  const card = page.locator('.ant-card', { has: page.locator('.ant-card-head-title', { hasText: 'Not Started' }) })
  await expect(card.locator('[role=button]').first()).toContainText('Huge')
  const unknowny = card.getByRole('button', { name: 'Unknowny' })
  await expect(unknowny).toContainText('–')
  await expect(unknowny).not.toContainText(/\b0(\.0)?\b/)
  await expect(content(page)).not.toContainText('N/A')
})

test.describe('What should I watch?', () => {
  const dialog = (page: Page) => page.getByRole('dialog', { name: 'What should I watch?' })
  const suggestion = (page: Page) => page.locator('#picker-suggestion h4')
  const openPicker = async (page: Page) => {
    await page.goto('/')
    await page.locator('#open-watch-picker').click()
    await expect(dialog(page)).toBeVisible()
  }

  test('suggests a not-started or in-progress show; Pick again changes it', async ({ page }) => {
    await openPicker(page)
    const first = await suggestion(page).textContent()
    expect(['Alpha', 'Unknowny', 'Fraction', 'Huge', 'Newbie']).toContain(first) // never Finished (completed)
    await page.locator('#picker-again').click()
    await expect(suggestion(page)).not.toHaveText(first ?? '')
  })

  test('Continue + a genre → a matching in-progress show', async ({ page }) => {
    await openPicker(page)
    await page.locator('#picker-mode').getByText('Continue').click()
    await dialog(page).getByRole('button', { name: 'Sci-Fi & Fantasy' }).click()
    await expect(suggestion(page)).toHaveText('Alpha') // the only in-progress Sci-Fi & Fantasy show
    await expect(page.locator('#picker-again')).toBeDisabled()
  })

  test('Open show closes the dialog and opens the show', async ({ page }) => {
    await openPicker(page)
    await page.locator('#picker-mode').getByText('Start new').click()
    const name = (await suggestion(page).textContent()) ?? ''
    await page.locator('#picker-open').click()
    await expect(dialog(page)).toBeHidden()
    await expect(page).toHaveURL(/\/shows\/\d+$/)
    await expect(content(page)).toContainText(name)
  })

  test('Escape closes it and focus returns to the button; shortcuts are off while open', async ({ page }) => {
    await openPicker(page)
    // antd moves focus into the dialog once its open animation ends; Escape is handled there
    await expect.poll(() => dialog(page).evaluate(d => d.contains(document.activeElement))).toBe(true)
    await page.keyboard.press('g')
    await page.keyboard.press('s')
    await expect(page).toHaveURL(/\/$/)
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
    await expect(page.locator('#open-watch-picker')).toBeFocused()
    await page.keyboard.press('g')
    await page.keyboard.press('s')
    await expect(page).toHaveURL(/\/shows$/) // back on once closed
  })

  test.describe('everything finished', () => {
    test.use({ csv: csv(row({ id: 1, name: 'Done', episodesWatched: '30', totalEpisodes: '30' }), row({ id: 2, name: 'Also done', episodesWatched: '30', totalEpisodes: '30' })) })

    test('says there is nothing to suggest', async ({ page }) => {
      await openPicker(page)
      await expect(dialog(page)).toContainText('Nothing left to start or continue')
      await expect(page.locator('#picker-suggestion')).toHaveCount(0)
    })
  })
})

test.describe('insights', () => {
  const insights = (page: Page) => page.locator('#insights')

  // TEST_CSV: every show with watch time is Drama; the 2020s hold the most (Fraction + Newbie = 58h)
  test('Dashboard states the genre share and the top decade; the genre links to Shows', async ({ page }) => {
    await page.goto('/')
    await expect(insights(page)).toContainText('Drama shows make up 100% of your watch time.')
    await expect(insights(page)).toContainText('Shows from the 2020s hold the most watch time (58h).')
    await insights(page).getByRole('link', { name: 'Shows in genre Drama' }).click()
    await expect(page).toHaveURL(/\/shows\?genre=Drama$/)
  })

  test('Statistics insights follow the scope (and their links keep it)', async ({ page }) => {
    await page.goto('/stats')
    await expect(insights(page)).toContainText('2020s')
    await page.goto('/stats?progress=completed') // Finished only: 2010, 450 min
    await expect(insights(page)).toContainText('Shows from the 2010s hold the most watch time (8h).')
    await insights(page).getByRole('link', { name: 'Shows first aired 2010–2019' }).click()
    await expect(page).toHaveURL(/\/shows\?progress=completed&years=2010-2019$/)
  })

  test.describe('a tiny library', () => {
    test.use({ csv: csv(row({ id: 1, name: 'Solo', runtimeWatched: '0', episodesWatched: '0' })) })

    test('no insight meets its minimum → no card', async ({ page }) => {
      await page.goto('/')
      await expect(page.locator('#open-watch-picker')).toBeVisible()
      await expect(insights(page)).toHaveCount(0)
    })
  })
})

