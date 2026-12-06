import { test, expect, header } from './fixtures'

// TEST_CSV shows: Alpha (1), Unknowny (2), Finished (6), Fraction (3), Huge (4), Newbie (5)

test.describe('404 page', () => {
  // (/stat, /show are aliases since 0.4.214 — they redirect; shell.spec.ts covers them)
  test("a typo'd page path suggests that page", async ({ page }) => {
    await page.goto('/stast')
    await expect(page).toHaveTitle(/^Page not found · /)
    const suggestion = page.locator('#notfound-suggestion')
    await expect(suggestion).toHaveText('Did you mean Statistics?')
    await suggestion.getByRole('link', { name: 'Statistics' }).click()
    await expect(page).toHaveURL(/\/stats$/)
    await expect(header(page, 'Statistics')).toBeVisible()
  })

  test('/shos suggests Shows', async ({ page }) => {
    await page.goto('/shos')
    await expect(page.locator('#notfound-suggestion')).toHaveText('Did you mean Shows?')
  })

  test('an unrelated path gets no suggestion', async ({ page }) => {
    await page.goto('/wp-admin')
    await expect(header(page, 'Page not found')).toBeVisible()
    await expect(page.locator('#notfound-search')).toBeVisible()
    await expect(page.locator('#notfound-suggestion')).toHaveCount(0)
  })

  test('search opens Shows searched for the text; a blank search does nothing', async ({
    page,
  }) => {
    await page.goto('/nope')
    const search = page.locator('#notfound-search')
    await expect(search).toHaveAttribute('name', 'q')
    await search.fill('   ')
    await search.press('Enter')
    await expect(page).toHaveURL(/\/nope$/)
    await search.fill('office')
    await search.press('Enter')
    await expect(page).toHaveURL(/\/shows\?q=office$/)
    await expect(header(page, 'Shows')).toBeVisible()
  })
})

test.describe('Show not found', () => {
  test('a readable show URL suggests the show; the first suggestion opens it', async ({ page }) => {
    await page.goto('/shows/finished')
    await expect(page).toHaveTitle(/^Show not found · /)
    const suggestions = page.locator('#notfound-suggestions').getByRole('link')
    await expect(suggestions.first()).toHaveText('Finished')
    await expect(suggestions.first()).toHaveAttribute('href', '/shows/6')
    await expect(page.locator('#notfound-search')).toHaveValue('finished')
    await suggestions.first().click()
    await expect(page).toHaveURL(/\/shows\/6$/)
    await expect(header(page, 'Finished')).toBeVisible()
  })

  test('dashes and case are insignificant; the search is pre-filled with the words', async ({
    page,
  }) => {
    await page.goto('/shows/NEW-bie')
    await expect(page.locator('#notfound-suggestions').getByRole('link').first()).toHaveText(
      'Newbie'
    )
    await expect(page.locator('#notfound-search')).toHaveValue('new bie')
  })

  test('no close name → no suggestions, search still there', async ({ page }) => {
    await page.goto('/shows/zzzz-qqqq')
    await expect(header(page, 'Show not found')).toBeVisible()
    await expect(page.locator('#notfound-suggestions')).toHaveCount(0)
    await expect(page.locator('#notfound-search')).toHaveValue('zzzz qqqq')
  })

  test('an unknown number → no suggestions, a way to the Shows list', async ({ page }) => {
    await page.goto('/shows/999999')
    await expect(page.locator('#notfound-id')).toContainText('No show has ID 999999')
    await expect(page.locator('#notfound-suggestions')).toHaveCount(0)
    await expect(page.locator('#notfound-search')).toHaveValue('')
    await page.locator('#notfound-shows-link').click()
    await expect(page).toHaveURL(/\/shows$/)
  })

  test('markup in the URL is shown as literal text', async ({ page }) => {
    await page.goto('/shows/%3Cb%3Ex%3C%2Fb%3E')
    const text = page.locator('#notfound-id')
    await expect(text).toContainText('<b>x</b>')
    await expect(text.locator('b')).toHaveCount(0)
    await expect(page.locator('.ant-layout-content b')).toHaveCount(0)
  })
})
