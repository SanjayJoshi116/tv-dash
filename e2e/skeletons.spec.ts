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
      // Grid.useBreakpoint() is empty on the very first render (and the route's HydrateFallback
      // skeleton is replaced by DataGate's once the page code loads): keep the settled count from
      // the poll instead of re-reading, which can land on that remount's first render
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
    const placeholder = await page.locator('#shows-skeleton-grid > *').first().boundingBox()
    release()
    await expect(showCards(page).first()).toBeVisible()
    const loaded = await showCards(page).first().boundingBox()
    expect(Math.abs(loaded!.x - placeholder!.x)).toBeLessThanOrEqual(8)
    expect(Math.abs(loaded!.width - placeholder!.width)).toBeLessThanOrEqual(8)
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
