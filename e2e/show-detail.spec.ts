import { csv } from '../src/utils/parseSeriesCsv.fixture'
import { test, expect, content, descriptionValue, fallbackIcon, isMarkedNode, markNode, row, scrollContent, spaNavigate, statistic, type Page } from './fixtures'

// The hero poster only — "More like this" thumbnails have their own posters
const heroImg = (page: Page) => content(page).locator('img:not(#more-like-this img)')

test.describe('Show Detail unknown values', () => {
  test('blank / 0 / N/A / negative values render "–"', async ({ page }) => {
    await page.goto('/shows/2')
    await expect(page.getByText('Unknowny').first()).toBeVisible()
    await expect(descriptionValue(page, 'Seasons')).toHaveText('–')
    await expect(descriptionValue(page, 'Ep. Runtime')).toHaveText('–') // CSV: -5
    await expect(statistic(page, 'Seasons Watched')).toContainText(/0\s*\/ –/)
    await expect(statistic(page, 'First Aired')).toContainText('–')
    await expect(page.locator('body')).not.toContainText('N/A')
    await expect(page.locator('body')).not.toContainText(/\b0\.0\b/)
    await expect(heroImg(page)).toHaveCount(0) // empty poster
    await expect(fallbackIcon(content(page)).first()).toBeVisible()
  })

  test('fractional season count and zero runtime render "–"', async ({ page }) => {
    await page.goto('/shows/3')
    await expect(page.getByText('Fraction').first()).toBeVisible()
    await expect(descriptionValue(page, 'Seasons')).toHaveText('–') // CSV: 2.5
    await expect(descriptionValue(page, 'Ep. Runtime')).toHaveText('–') // CSV: 0
    await expect(page.locator('body')).not.toContainText(/(^|[^\d.])2\.5\b/) // popularity "12.5" is fine
  })

  test('huge season count does not render millions of season tags', async ({ page }) => {
    await page.goto('/shows/4')
    await expect(page.getByText('Huge').first()).toBeVisible({ timeout: 5000 })
    await expect(descriptionValue(page, 'Seasons')).toHaveText('–') // CSV: 1e7
    expect(await page.locator('.ant-tag').count()).toBeLessThan(50)
  })
})

test('stat tiles never overflow or clip their value at in-between widths', async ({ page }) => {
  for (const width of [600, 900, 1100, 1250]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/shows/5') // Newbie: "20 / 40", "50h 0m"
    await expect(page.getByText('Newbie').first()).toBeVisible()
    const issues = await content(page).locator('.ant-statistic').evaluateAll(stats => stats.slice(0, 4).flatMap(s => {
      const card = s.closest('.ant-card')!.getBoundingClientRect()
      const value = s.querySelector('.ant-statistic-content') as HTMLElement
      const over = value.getBoundingClientRect().right > card.right + 0.5
      const clipped = value.scrollWidth > value.clientWidth + 1
      return over || clipped ? [`${value.textContent} (over=${over} clipped=${clipped})`] : []
    }))
    expect(issues, `width ${width}`).toEqual([])
  }
})

test('poster fallback is per URL across client-side navigation', async ({ page }) => {
  await page.goto('/shows/1') // broken poster
  await expect(page.getByText('Alpha').first()).toBeVisible()
  await expect(fallbackIcon(content(page)).first()).toBeVisible()
  await expect(heroImg(page)).toHaveCount(0)

  await spaNavigate(page, '/shows/5') // same component instance, good poster
  await expect(page.getByText('Newbie').first()).toBeVisible()
  await expect(heroImg(page)).toHaveAttribute('src', /^data:image\/png/)

  await spaNavigate(page, '/shows/1')
  await expect(page.getByText('Alpha').first()).toBeVisible()
  await expect(heroImg(page)).toHaveCount(0)
})

test.describe('More like this', () => {
  // Own CSV: explicit creators / networks, so overlaps are exactly what each row says
  test.use({
    csv: csv(
      row({ id: 1, name: 'Heist', genres: 'Drama,Crime', keywords: 'heist,family', creators: 'Ann', networks: 'HBO' }),
      row({ id: 2, name: 'Twin', genres: 'Drama,Crime', keywords: 'heist', creators: 'Ann', networks: 'HBO', rating: '6.0' }),
      row({ id: 3, name: 'Loose', genres: 'Drama,Comedy', keywords: 'other', creators: 'Bob', networks: 'Other', rating: '9.9', poster: '' }),
      row({ id: 4, name: 'Lonely', genres: 'Animation', keywords: 'space', creators: 'Zed', networks: 'Solo' }),
    ),
  })
  const section = (page: Page) => page.locator('#more-like-this')
  const items = (page: Page) => section(page).getByRole('button')

  test('ranks the closest show first; poster fallback in a suggestion', async ({ page }) => {
    await page.goto('/shows/1')
    await expect(items(page)).toHaveCount(2)
    await expect(items(page).nth(0)).toHaveAccessibleName('Twin')
    await expect(items(page).nth(1)).toHaveAccessibleName('Loose')
    await expect(items(page).nth(1).locator('img')).toHaveCount(0)
    await expect(fallbackIcon(items(page).nth(1))).toBeVisible()
    await expect(items(page).nth(1)).toContainText('9.9')
  })

  test('hidden for a show nothing overlaps', async ({ page }) => {
    await page.goto('/shows/4')
    await expect(page.locator('.ant-layout-content h3').first()).toHaveText('Lonely')
    await expect(section(page)).toHaveCount(0)
  })

  test('Enter on a suggestion: same page instance, scrolled to top, its own suggestions', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 400 })
    await page.goto('/shows/1')
    const title = page.locator('.ant-layout-content h3').first()
    await expect(title).toHaveText('Heist')
    await markNode(title)
    await scrollContent(page, 2000)
    await items(page).nth(0).focus()
    await page.keyboard.press('Enter')
    await expect(title).toHaveText('Twin')
    await expect(page).toHaveURL(/\/shows\/2$/)
    expect(await isMarkedNode(title)).toBe(true)
    await expect.poll(() => content(page).evaluate(el => el.scrollTop)).toBe(0)
    await expect(items(page).nth(0)).toHaveAccessibleName('Heist')
  })
})

test.describe('Watch order', () => {
  const nav = (page: Page) => page.locator('#watch-order')
  const title = (page: Page) => page.locator('.ant-layout-content h3').first()

  test('first show: position badge, no "before", link to the next show', async ({ page }) => {
    await page.goto('/shows/1')
    await expect(title(page)).toHaveText('Alpha')
    await expect(page.locator('#watch-order-position')).toHaveText('#1 of 6 in watch order')
    await expect(page.locator('#watch-order-before')).toHaveCount(0)
    const after = page.locator('#watch-order-after')
    await expect(after).toHaveAccessibleName('Watched after: Unknowny')
    await expect(after).toHaveAttribute('href', '/shows/2')
    await after.click()
    await expect(title(page)).toHaveText('Unknowny')
    await expect(page.locator('#watch-order-position')).toHaveText('#2 of 6 in watch order')
    await expect(page.locator('#watch-order-before')).toHaveAccessibleName('Watched before: Alpha')
  })

  test('most recent show: only "before"', async ({ page }) => {
    await page.goto('/shows/5')
    await expect(title(page)).toHaveText('Newbie')
    await expect(page.locator('#watch-order-position')).toHaveText('#6 of 6 in watch order')
    await expect(nav(page).locator('#watch-order-before')).toHaveAccessibleName('Watched before: Huge')
    await expect(page.locator('#watch-order-after')).toHaveCount(0)
  })
})

test.describe('Library context', () => {
  test('ranks over known values (ties share a rank); raw popularity as hover text; TMDB link', async ({ page }) => {
    await page.goto('/shows/1') // Alpha: rating 8.5 (2nd of 5 known), 450 min (tied with 2 others, under 3000)
    await expect(page.locator('.ant-layout-content h3').first()).toHaveText('Alpha')
    await expect(descriptionValue(page, 'Rating rank')).toHaveText('#2 of 5')
    await expect(descriptionValue(page, 'Watch-time rank')).toHaveText('#2 of 6')
    await expect(descriptionValue(page, 'Popularity')).toHaveText('#1 of 6')
    await expect(descriptionValue(page, 'Popularity').locator('[title="12.5"]')).toHaveCount(1)
    await expect(page.locator('#library-highlight')).toHaveCount(0) // 6 shows: too few for "top 10%"
    const tmdb = page.locator('#open-on-tmdb')
    await expect(tmdb).toHaveAttribute('href', 'https://www.themoviedb.org/tv/1')
    await expect(tmdb).toHaveAttribute('target', '_blank')
    await expect(tmdb).toHaveAttribute('rel', /noopener/)
  })

  test('unknown rating → no rating rank', async ({ page }) => {
    await page.goto('/shows/2') // Unknowny: rating 0 → unknown
    await expect(page.locator('.ant-layout-content h3').first()).toHaveText('Unknowny')
    await expect(descriptionValue(page, 'Rating rank')).toHaveCount(0)
    await expect(page.locator('#open-on-tmdb')).toHaveAttribute('href', 'https://www.themoviedb.org/tv/2')
  })

  test.describe('top-10% highlight', () => {
    // 10 rated shows: #1 by rating is in the top 10%, #2 isn't (watch time rises with the id, so #2 isn't top-watched either)
    test.use({ csv: csv(...Array.from({ length: 10 }, (_, i) => row({ id: i + 1, name: `Show ${i + 1}`, rating: String(9 - i * 0.5), runtimeWatched: String(100 + i) }))) })

    test('shown for the top-rated show only', async ({ page }) => {
      await page.goto('/shows/1')
      await expect(page.locator('#library-highlight')).toHaveText('Top 10% rated in your library')
      await spaNavigate(page, '/shows/2')
      await expect(page.locator('.ant-layout-content h3').first()).toHaveText('Show 2')
      await expect(page.locator('#library-highlight')).toHaveCount(0)
    })
  })
})
