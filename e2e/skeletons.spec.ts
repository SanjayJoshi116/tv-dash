import { test, expect, content, header, holdRoute, row, showCards, CSV_GLOB, type Page } from './fixtures'
import { csv } from '../src/utils/parseSeriesCsv.fixture'

const skeleton = (page: Page) => content(page).locator('.page-skeleton')

// Column count of the CSS grid an element sits in (or is)
const gridColumns = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate(el => {
    const grid = getComputedStyle(el).display === 'grid' ? el : el.parentElement
    return grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 0
  })

test.describe('while the CSV loads', () => {
  for (const [path, label, ready] of [
    ['/', 'Loading dashboard…', 'Highlights'],
    ['/shows', 'Loading shows…', 'Alpha'],
    ['/shows/1', 'Loading show…', 'Show Details'],
    ['/stats', 'Loading statistics…', 'Top Genres'],
  ] as const) {
    test(`${path} shows its skeleton — busy, labelled, shapes hidden — then the page`, async ({ page }) => {
      const release = await holdRoute(page, CSV_GLOB)
      await page.goto(path)
      const status = content(page).getByRole('status')
      await expect(status).toBeVisible()
      await expect(status).toHaveAttribute('aria-busy', 'true')
      await expect(status).toContainText(label)
      await expect(status.locator('[aria-hidden="true"]').first()).toBeVisible()
      await expect(content(page).locator('.ant-spin')).toHaveCount(0)

      release()
      await expect(content(page).getByText(ready).first()).toBeVisible()
      await expect(skeleton(page)).toHaveCount(0)
    })
  }
})

test.describe('Shows placeholder grid', () => {
  // SHOW_GRID_COLUMNS at each width (xl / md / base)
  for (const [width, columns] of [[1280, 6], [768, 4], [375, 2]]) {
    test(`same column count as the loaded grid at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      const release = await holdRoute(page, CSV_GLOB)
      await page.goto('/shows')
      await expect(page.locator('#shows-skeleton-grid')).toBeVisible()
      // (Since 0.4.84 the column count is right from the first render — useBreakpoints — so the
      // re-read could no longer land on a one-column frame; the poll stays as the settled read)
      let placeholder = 0
      await expect
        .poll(async () => (placeholder = await gridColumns(page, '#shows-skeleton-grid')))
        .toBe(columns)
      release()
      await expect(showCards(page).first()).toBeVisible()
      // ShowCard's wrapper is the grid cell; its parent is the grid
      const loaded = await showCards(page).first().evaluate(el => {
        let n: Element | null = el
        while (n && getComputedStyle(n).display !== 'grid') n = n.parentElement
        return n ? getComputedStyle(n).gridTemplateColumns.split(' ').length : 0
      })
      expect(placeholder).toBeGreaterThan(0)
      expect(placeholder).toBe(loaded)
    })
  }
})

test('the placeholder grid never shows a one-column frame (first render included)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  // Record the placeholder grid's column count on every DOM change, from the very first one — the
  // route's HydrateFallback skeleton is replaced by DataGate's once the page code loads (a remount)
  await page.addInitScript(() => {
    const seen: number[] = []
    ;(window as unknown as { __gridColumns: number[] }).__gridColumns = seen
    const record = () => {
      const grid = document.getElementById('shows-skeleton-grid')
      if (grid) seen.push(getComputedStyle(grid).gridTemplateColumns.split(' ').length)
    }
    new MutationObserver(record).observe(document, { childList: true, subtree: true, attributes: true })
  })
  const release = await holdRoute(page, CSV_GLOB)
  await page.goto('/shows')
  await expect(page.locator('#shows-skeleton-grid')).toBeVisible()
  await expect.poll(() => page.evaluate(() => (window as unknown as { __gridColumns: number[] }).__gridColumns.length)).toBeGreaterThan(0)
  release()
  await expect(showCards(page).first()).toBeVisible()
  const seen = await page.evaluate(() => (window as unknown as { __gridColumns: number[] }).__gridColumns)
  expect(seen.length).toBeGreaterThan(0)
  expect(new Set(seen)).toEqual(new Set([6]))
})

test.describe('little layout shift', () => {
  // A clean CSV: TEST_CSV's skipped rows add the shell's warning banner above the page after load,
  // which moves every page down (not the skeleton's job)
  test.use({
    viewport: { width: 1280, height: 900 },
    csv: csv(...Array.from({ length: 8 }, (_, i) => row({ id: i + 1, name: `Show ${i + 1}`, poster: '' }))),
  })

  test('Dashboard: the first stat tile appears where its placeholder was (± 8px)', async ({ page }) => {
    const release = await holdRoute(page, CSV_GLOB)
    await page.goto('/')
    const placeholder = await skeleton(page).locator('.ant-card').first().boundingBox()
    release()
    const tile = page.locator('#dashboard-section-stats .ant-card').first()
    await expect(tile).toBeVisible()
    const loaded = await tile.boundingBox()
    expect(Math.abs(loaded!.x - placeholder!.x)).toBeLessThanOrEqual(8)
    expect(Math.abs(loaded!.y - placeholder!.y)).toBeLessThanOrEqual(8)
  })

  test('Shows: the first poster cell appears where its placeholder was (± 8px horizontally)', async ({ page }) => {
    const release = await holdRoute(page, CSV_GLOB)
    await page.goto('/shows')
    // Read the boxes with retries: the route's placeholder is replaced by DataGate's (a remount) and a
    // card can re-render between toBeVisible and boundingBox, which then returns null
    type Box = NonNullable<Awaited<ReturnType<ReturnType<Page['locator']>['boundingBox']>>>
    const box = async (locate: () => ReturnType<Page['locator']>): Promise<Box> => {
      let found: Box | null = null
      await expect.poll(async () => (found = await locate().boundingBox()) !== null).toBe(true)
      return found!
    }
    const placeholder = await box(() => page.locator('#shows-skeleton-grid > *').first())
    release()
    await expect(showCards(page).first()).toBeVisible()
    const loaded = await box(() => showCards(page).first())
    expect(Math.abs(loaded.x - placeholder.x)).toBeLessThanOrEqual(8)
    expect(Math.abs(loaded.width - placeholder.width)).toBeLessThanOrEqual(8)
  })
})

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('placeholders do not animate', async ({ page }) => {
    const release = await holdRoute(page, CSV_GLOB)
    await page.goto('/stats')
    await expect(skeleton(page)).toBeVisible()
    expect(await skeleton(page).evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0)
    release()
  })
})

test.describe('without reduced motion', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('placeholders shimmer', async ({ page }) => {
    const release = await holdRoute(page, CSV_GLOB)
    await page.goto('/stats')
    await expect(skeleton(page)).toBeVisible()
    await expect.poll(() => skeleton(page).evaluate(el => el.getAnimations({ subtree: true }).length)).toBeGreaterThan(0)
    release()
  })
})

test('first load with the page code held back: the skeleton shows inside the layout', async ({ page }) => {
  const release = await holdRoute(page, '**/src/pages/StatisticsPage.tsx*')
  await page.goto('/stats')
  await expect(skeleton(page)).toBeVisible()
  await expect(skeleton(page)).toContainText('Loading statistics…')
  await expect(header(page, 'Statistics')).toBeVisible()
  release()
  await expect(page.getByText('Top Genres').first()).toBeVisible()
  await expect(skeleton(page)).toHaveCount(0)
})

// Show Detail's hero: the placeholder poster and the loaded poster (or its no-poster placeholder) share
// one layout helper (heroLayout) — same width / left edge, beside the text from md up, above it below
test.describe('Show Detail hero placeholder', () => {
  // TEST_CSV: show 6 has a (working) poster, show 2 none
  type Box = NonNullable<Awaited<ReturnType<ReturnType<Page['locator']>['boundingBox']>>>
  // Retrying read: the route's placeholder is replaced by DataGate's (a remount)
  const box = async (locate: () => ReturnType<Page['locator']>): Promise<Box> => {
    let found: Box | null = null
    await expect.poll(async () => (found = await locate().boundingBox()) !== null).toBe(true)
    return found!
  }
  const placeholderPoster = (page: Page) => page.locator('#show-skeleton-poster')
  const heroPoster = (page: Page) => page.locator('#show-hero > :first-child')
  const heroText = (page: Page) => page.locator('#show-hero > :nth-child(2)')

  async function boxes(page: Page, width: number, id: number) {
    await page.setViewportSize({ width, height: 900 })
    const release = await holdRoute(page, CSV_GLOB)
    await page.goto(`/shows/${id}`)
    const placeholder = await box(() => placeholderPoster(page))
    release()
    await expect(page.locator('#show-hero')).toBeVisible()
    await expect(placeholderPoster(page)).toHaveCount(0)
    return { placeholder, loaded: await box(() => heroPoster(page)), text: await box(() => heroText(page)) }
  }

  test('1280px: same width and left edge, beside the title', async ({ page }) => {
    const { placeholder, loaded, text } = await boxes(page, 1280, 6)
    expect(Math.abs(loaded.width - placeholder.width)).toBeLessThanOrEqual(8)
    expect(Math.abs(loaded.x - placeholder.x)).toBeLessThanOrEqual(8)
    expect(text.x).toBeGreaterThanOrEqual(loaded.x + loaded.width)
  })

  test('375px: poster above the title at full width, like its placeholder', async ({ page }) => {
    const { placeholder, loaded, text } = await boxes(page, 375, 6)
    expect(Math.abs(loaded.width - placeholder.width)).toBeLessThanOrEqual(8)
    expect(Math.abs(loaded.x - placeholder.x)).toBeLessThanOrEqual(8)
    expect(text.y).toBeGreaterThanOrEqual(loaded.y + loaded.height)
  })

  test('1280px, no poster: the fallback is as wide as a poster', async ({ page }) => {
    const { placeholder, loaded } = await boxes(page, 1280, 2)
    expect(Math.abs(loaded.width - placeholder.width)).toBeLessThanOrEqual(8)
  })
})
