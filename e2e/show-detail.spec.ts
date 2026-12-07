import { csv } from '../src/utils/parseSeriesCsv.fixture'
import { contrastRgb, type Rgb } from '../src/utils/color'
import {
  test,
  expect,
  content,
  GOOD_POSTER,
  descriptionValue,
  posterPlaceholder,
  isMarkedNode,
  markNode,
  row,
  scrollContent,
  solidPng,
  spaNavigate,
  statistic,
  type Page,
  stableList,
} from './fixtures'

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
    await expect(posterPlaceholder(content(page)).first()).toBeVisible()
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
  // ~21 s in a full parallel run (2026-12-04) against the 30 s limit
  test.slow()
  for (const width of [600, 900, 1100, 1250]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/shows/5') // Newbie: "20 / 40", "2d 2h" (3000 min)
    await expect(page.getByText('Newbie').first()).toBeVisible()
    // The four tiles first: an empty list would "settle" as no issues without measuring anything
    await expect(content(page).locator('.ant-statistic').nth(3)).toBeVisible()
    const issues = await stableList(
      content(page).locator('.ant-statistic'),
      (stats) =>
        stats.slice(0, 4).flatMap((s) => {
          const card = s.closest('.ant-card')!.getBoundingClientRect()
          const value = s.querySelector('.ant-statistic-content') as HTMLElement
          const over = value.getBoundingClientRect().right > card.right + 0.5
          const clipped = value.scrollWidth > value.clientWidth + 1
          return over || clipped ? [`${value.textContent} (over=${over} clipped=${clipped})`] : []
        }),
      { allowEmpty: true }
    )
    expect(issues, `width ${width}`).toEqual([])
  }
})

test('poster fallback is per URL across client-side navigation', async ({ page }) => {
  await page.goto('/shows/1') // broken poster
  await expect(page.getByText('Alpha').first()).toBeVisible()
  await expect(posterPlaceholder(content(page)).first()).toBeVisible()
  await expect(heroImg(page)).toHaveCount(0)

  await spaNavigate(page, '/shows/5') // same component instance, good poster
  await expect(page.getByText('Newbie').first()).toBeVisible()
  await expect(heroImg(page)).toHaveAttribute('src', GOOD_POSTER)

  await spaNavigate(page, '/shows/1')
  await expect(page.getByText('Alpha').first()).toBeVisible()
  await expect(heroImg(page)).toHaveCount(0)
})

test.describe('More like this', () => {
  // Own CSV: explicit creators / networks, so overlaps are exactly what each row says
  test.use({
    csv: csv(
      row({
        id: 1,
        name: 'Heist',
        genres: 'Drama,Crime',
        keywords: 'heist,family',
        creators: 'Ann',
        networks: 'HBO',
      }),
      row({
        id: 2,
        name: 'Twin',
        genres: 'Drama,Crime',
        keywords: 'heist',
        creators: 'Ann',
        networks: 'HBO',
        rating: '6.0',
      }),
      row({
        id: 3,
        name: 'Loose',
        genres: 'Drama,Comedy',
        keywords: 'other',
        creators: 'Bob',
        networks: 'Other',
        rating: '9.9',
        poster: '',
        // Not started: its suggestion carries the mark
        seasonsWatched: '',
        episodesWatched: '0',
        runtimeWatched: '0',
      }),
      row({
        id: 4,
        name: 'Lonely',
        genres: 'Animation',
        keywords: 'space',
        creators: 'Zed',
        networks: 'Solo',
      })
    ),
  })
  const section = (page: Page) => page.locator('#more-like-this')
  const items = (page: Page) => section(page).getByRole('link')

  test('ranks the closest show first; poster fallback in a suggestion', async ({ page }) => {
    await page.goto('/shows/1')
    await expect(items(page)).toHaveCount(2)
    await expect(items(page).nth(0)).toHaveAccessibleName(/^Twin, /)
    await expect(items(page).nth(1)).toHaveAccessibleName(/^Loose, /)
    await expect(items(page).nth(0)).toHaveAttribute('href', '/shows/2')
    await expect(items(page).nth(1).locator('img')).toHaveCount(0)
    await expect(posterPlaceholder(items(page).nth(1))).toBeVisible()
    await expect(items(page).nth(1)).toContainText('9.9')
  })

  test('each suggestion says why; a not-started one is marked', async ({ page }) => {
    await page.goto('/shows/1')
    const twin = items(page).nth(0)
    const loose = items(page).nth(1)
    await expect(twin.locator('.similar-reason')).toHaveText('Same creator · 2 shared genres')
    await expect(twin.locator('.similar-not-started')).toHaveCount(0)
    await expect(twin).toHaveAccessibleName(/, Same creator · 2 shared genres$/)
    await expect(loose.locator('.similar-reason')).toHaveText('1 shared genre')
    await expect(loose.locator('.similar-not-started')).toHaveText('Not started')
    await expect(loose).toHaveAccessibleName(/, 1 shared genre, not started$/)
  })

  test('hidden for a show nothing overlaps', async ({ page }) => {
    await page.goto('/shows/4')
    await expect(page.locator('.ant-layout-content h3').first()).toHaveText('Lonely')
    await expect(section(page)).toHaveCount(0)
  })

  test('Enter on a suggestion: same page instance, scrolled to top, its own suggestions', async ({
    page,
  }) => {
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
    await expect.poll(() => content(page).evaluate((el) => el.scrollTop)).toBe(0)
    await expect(items(page).nth(0)).toHaveAccessibleName(/^Heist, /)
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
    await expect(nav(page).locator('#watch-order-before')).toHaveAccessibleName(
      'Watched before: Huge'
    )
    await expect(page.locator('#watch-order-after')).toHaveCount(0)
  })
})

test.describe('Library context', () => {
  test('ranks over known values (ties share a rank); raw popularity as hover text; TMDB link', async ({
    page,
  }) => {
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
    await expect(page.locator('#open-on-tmdb')).toHaveAttribute(
      'href',
      'https://www.themoviedb.org/tv/2'
    )
  })

  test.describe('top-10% highlight', () => {
    // 10 rated shows: #1 by rating is in the top 10%, #2 isn't (watch time rises with the id, so #2 isn't top-watched either)
    test.use({
      csv: csv(
        ...Array.from({ length: 10 }, (_, i) =>
          row({
            id: i + 1,
            name: `Show ${i + 1}`,
            rating: String(9 - i * 0.5),
            runtimeWatched: String(100 + i),
          })
        )
      ),
    })

    test('shown for the top-rated show only', async ({ page }) => {
      await page.goto('/shows/1')
      await expect(page.locator('#library-highlight')).toHaveText('Top 10% rated in your library')
      await spaNavigate(page, '/shows/2')
      await expect(page.locator('.ant-layout-content h3').first()).toHaveText('Show 2')
      await expect(page.locator('#library-highlight')).toHaveCount(0)
    })
  })
})

// Poster tint: real solid-color PNGs on TMDB-shaped URLs (route-served). The tint image is the
// `w92` rendition, loaded with crossOrigin; the visible poster is `w500`, loaded without.
const TMDB = 'https://image.tmdb.org/t/p'
const POSTERS: Record<string, { color: [number, number, number]; cors: boolean }> = {
  'blue.png': { color: [30, 60, 200], cors: true },
  'red.png': { color: [220, 20, 40], cors: true },
  'nocors.png': { color: [30, 160, 60], cors: false },
}

async function servePosters(page: Page) {
  await page.route(`${TMDB}/**`, (route) => {
    const file = route.request().url().split('/').pop() ?? ''
    const p = Object.prototype.hasOwnProperty.call(POSTERS, file) ? POSTERS[file] : null
    if (!p) return route.fulfill({ status: 404, body: '' })
    return route.fulfill({
      status: 200,
      contentType: 'image/png',
      // No-CORS = another origin's header: with none at all, Playwright's fulfill adds a permissive one
      headers: { 'Access-Control-Allow-Origin': p.cors ? '*' : 'https://elsewhere.example' },
      body: solidPng(...p.color),
    })
  })
}

const hero = (page: Page) => page.locator('#show-hero')

// Parses a computed rgb() / rgba() color; alpha composited over `under` when given
function parseCss(c: string, under?: Rgb): Rgb {
  const [r, g, b, a = 1] = (c.match(/[\d.]+/g) ?? []).map(Number)
  // An unreadable value (transparent, a keyword) must fail, not read as black
  if (r == null || g == null || b == null) throw new Error(`parseCss: no rgb() channels in "${c}"`)
  if (!under || a >= 1) return [r, g, b]
  return [
    under[0] + (r - under[0]) * a,
    under[1] + (g - under[1]) * a,
    under[2] + (b - under[2]) * a,
  ]
}

test.describe('Poster tint', () => {
  test.use({
    csv: csv(
      row({ id: 1, name: 'Blue', poster: `${TMDB}/w500/blue.png` }),
      row({ id: 2, name: 'Red', poster: `${TMDB}/w500/red.png` }),
      row({ id: 3, name: 'NoCors', poster: `${TMDB}/w500/nocors.png` })
    ),
  })

  test('tinted from the poster, text ≥ 4.5:1, changes with the show', async ({ page }) => {
    await servePosters(page)
    await page.goto('/shows/1')
    await expect(hero(page)).toHaveAttribute('data-tinted', 'true')
    const docBg = await page.evaluate(
      () => getComputedStyle(document.documentElement).backgroundColor
    )
    // The tint fades in (background-color transition): read it once it's opaque
    await expect
      .poll(() => hero(page).evaluate((el) => getComputedStyle(el).backgroundColor))
      .toMatch(/^rgb\(/)
    const bg = await hero(page).evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(bg).not.toBe(docBg)
    const bgRgb = parseCss(bg)
    expect(bgRgb[2]).toBeGreaterThan(bgRgb[0]) // blue-ish
    // Title and a secondary text against the tint
    for (const sel of ['h3', '.ant-typography-secondary']) {
      if (!(await hero(page).locator(sel).count())) continue
      const color = await hero(page)
        .locator(sel)
        .first()
        .evaluate((el) => getComputedStyle(el).color)
      expect(contrastRgb(parseCss(color, bgRgb), bgRgb), sel).toBeGreaterThanOrEqual(4.5)
    }
    // The visible poster is the w500 one, without crossOrigin
    const img = hero(page).locator('img')
    await expect(img).toHaveAttribute('src', `${TMDB}/w500/blue.png`)
    expect(await img.getAttribute('crossorigin')).toBeNull()

    await spaNavigate(page, '/shows/2')
    await expect(hero(page).locator('h3')).toHaveText('Red')
    await expect
      .poll(async () => {
        const c = parseCss(await hero(page).evaluate((el) => getComputedStyle(el).backgroundColor))
        return c[0] > c[2]
      })
      .toBe(true)
  })

  test.describe('poster without CORS', () => {
    test.use({ allowConsoleErrors: /CORS policy|ERR_FAILED/ })

    test('no tint, the poster still shows', async ({ page }) => {
      await servePosters(page)
      // The tint request is blocked by CORS: it ends as a failed request, not a response
      const isTint = (r: { url(): string }) => r.url().endsWith('/w92/nocors.png')
      const tintSettled = Promise.race([
        page.waitForResponse(isTint),
        page.waitForEvent('requestfailed', isTint),
      ])
      await page.goto('/shows/3')
      const img = hero(page).locator('img')
      await expect(img).toBeVisible()
      await expect
        .poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth))
        .toBeGreaterThan(0)
      // Give the tint request time to fail, then check nothing was applied
      await tintSettled
      await expect(hero(page)).not.toHaveAttribute('data-tinted', 'true')
      expect(await hero(page).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
        'rgba(0, 0, 0, 0)'
      )
    })
  })

  test.describe('High Contrast', () => {
    test.use({ theme: 'High Contrast' })

    test('never tinted', async ({ page }) => {
      await servePosters(page)
      await page.goto('/shows/1')
      await page.waitForResponse((r) => r.url().endsWith('/w92/blue.png'))
      await expect(hero(page).locator('h3')).toHaveText('Blue')
      await expect(hero(page)).not.toHaveAttribute('data-tinted', 'true')
    })
  })

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' })

    test('the tint appears without a transition', async ({ page }) => {
      await servePosters(page)
      await page.goto('/shows/1')
      await expect(hero(page)).toHaveAttribute('data-tinted', 'true')
      expect(await hero(page).evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s')
    })
  })
})

test('a broken poster → no tint', async ({ page }) => {
  await page.goto('/shows/1') // Alpha: BROKEN_POSTER
  await expect(page.locator('#show-hero')).toBeVisible()
  await expect(posterPlaceholder(page.locator('#show-hero')).first()).toBeVisible()
  await expect(page.locator('#show-hero')).not.toHaveAttribute('data-tinted', 'true')
})

test.describe('Last Watched (v0.4.182)', () => {
  test('the detail page shows a known date; a show without one shows nothing', async ({ page }) => {
    await page.goto('/shows/5') // TEST_CSV Newbie
    await expect(page.locator('#last-watched')).toHaveText('Last watched · Feb 1, 2027')
    await spaNavigate(page, '/shows/1') // Alpha: none
    await expect(content(page).getByRole('heading', { name: 'Alpha', exact: true })).toBeVisible()
    await expect(page.locator('#last-watched')).toHaveCount(0)
  })

  test.describe('a CSV from before the column', () => {
    // The header and every row without the last two (Last Watched, Partial Season) fields
    const old = csv(row({ id: 1, name: 'Old Show' }), row({ id: 2, name: 'Older Show' }))
      .split('\n')
      .map((line) => line.replace(/,Last Watched,Partial Season$/, '').replace(/,,$/, ''))
      .join('\n')
    test.use({ csv: old })

    test('loads as before, with no warning', async ({ page }) => {
      await page.goto('/shows')
      await expect(content(page).getByText('Old Show', { exact: true }).first()).toBeVisible()
      await expect(content(page).getByText('Older Show', { exact: true }).first()).toBeVisible()
      await expect(page.locator('#csv-warnings')).toHaveCount(0)
      await page.goto('/shows/1')
      await expect(
        content(page).getByRole('heading', { name: 'Old Show', exact: true })
      ).toBeVisible()
      await expect(page.locator('#last-watched')).toHaveCount(0)
    })
  })
})

test.describe('Season in progress (v0.4.183)', () => {
  test('Show Detail shows it and makes it the next season', async ({ page }) => {
    await page.goto('/shows/5') // TEST_CSV Newbie: S2:5/8
    await expect(page.locator('#season-in-progress')).toHaveText(
      'In progress · S2 · 5 of 8 episodes'
    )
    await expect(content(page).getByText('Next · Season 2')).toBeVisible()
    await spaNavigate(page, '/shows/1') // Alpha: S2:3, no count
    await expect(page.locator('#season-in-progress')).toHaveText('In progress · S2 · 3 episodes')
  })
})

test.describe('Season in progress: a malformed value', () => {
  // Its own CSV: the notice would change TEST_CSV's shared warnings banner for every spec
  test.use({
    csv: csv(
      row({ id: 3, name: 'Garbled', seasons: '4', seasonsWatched: '1', partialSeason: 'S3:x' })
    ),
  })

  test('no season in progress, a notice for the record', async ({ page }) => {
    await page.goto('/shows/3')
    await expect(content(page).getByRole('heading', { name: 'Garbled', exact: true })).toBeVisible()
    await expect(page.locator('#season-in-progress')).toHaveCount(0)
    await expect(content(page).getByText('Next · Season 2')).toBeVisible()
    await page.goto('/')
    await expect(page.locator('#csv-warnings-summary')).toHaveText(
      '1 unreadable season in progress'
    )
  })
})
