import {
  test,
  expect,
  quickSwitcherInput as input,
  row,
  shownTexts,
  type Page,
  stableBox,
} from './fixtures'
import { csv } from '../src/utils/parseSeriesCsv.fixture'

// Ctrl/⌘ K quick switcher: recent shows, grouped matches, where each result leads.
test.use({
  csv: csv(
    row({ id: 1, name: 'Breaking Bad', creators: 'Vince Gilligan', poster: '' }),
    row({ id: 2, name: 'Pokémon', creators: 'Satoshi Tajiri', poster: '' }),
    row({ id: 3, name: '<b>Bold</b>', creators: 'Someone', poster: '' }),
    row({ id: 4, name: 'Better Call Saul', creators: 'Vince Gilligan,Peter Gould', poster: '' })
  ),
})

const options = (page: Page) => page.getByRole('listbox', { name: 'Results' }).getByRole('option')
// Option texts without the poster placeholder's (aria-hidden) initials — every row here is posterless
const optionTexts = (page: Page) => shownTexts(options(page))
const open = async (page: Page) => {
  await page.keyboard.press('ControlOrMeta+k')
  await expect(input(page)).toBeFocused()
}

test('empty field lists the most recently watched shows', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Highlights')).toBeVisible()
  await open(page)
  await expect
    .poll(() => optionTexts(page))
    .toEqual(['Better Call Saul', '<b>Bold</b>', 'Pokémon', 'Breaking Bad'])
})

test('accent-insensitive show match → Enter opens the show and closes the switcher', async ({
  page,
}) => {
  await page.goto('/')
  await open(page)
  await input(page).fill('pokemon')
  await expect.poll(async () => (await optionTexts(page))[0]).toBe('Pokémon')
  await expect(options(page).last()).toHaveText("Search all shows for 'pokemon'")
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/shows\/2$/)
  await expect(input(page)).toHaveCount(0)
})

test('arrow keys + Enter on a creator → Shows searching for that name', async ({ page }) => {
  await page.goto('/')
  await open(page)
  await input(page).fill('gilli')
  await expect(page.getByRole('listbox', { name: 'Results' })).toContainText('Creators')
  // Shows: none match "gilli" by name → the creator is first
  await expect(options(page).first()).toHaveText('Vince Gilligan')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowUp')
  await expect(options(page).first()).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/shows\?q=Vince\+Gilligan$/)
})

test('"Search all" → Shows search', async ({ page }) => {
  await page.goto('/')
  await open(page)
  await input(page).fill('bad')
  await options(page).last().click()
  await expect(page).toHaveURL(/\/shows\?q=bad$/)
})

// v0.4.129
test('a typo → "Did you mean …?" last; choosing it opens the show', async ({ page }) => {
  await page.goto('/')
  await open(page)
  await input(page).fill('brekaing bad')
  // "Search all shows for '…'", then the close match
  await expect(options(page)).toHaveText([
    "Search all shows for 'brekaing bad'",
    'Did you mean Breaking Bad?',
  ])
  await page.keyboard.press('ArrowDown')
  await expect(options(page).last()).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/shows\/1$/)
})

test('an exact name match → no "Did you mean"', async ({ page }) => {
  await page.goto('/')
  await open(page)
  await input(page).fill('breaking')
  await expect.poll(async () => (await optionTexts(page))[0]).toBe('Breaking Bad')
  await expect(page.getByRole('listbox', { name: 'Results' })).not.toContainText('Did you mean')
})

test('show names render as text, not markup', async ({ page }) => {
  await page.goto('/')
  await open(page)
  await input(page).fill('bold')
  await expect.poll(async () => (await optionTexts(page))[0]).toBe('<b>Bold</b>')
  await expect(page.getByRole('listbox', { name: 'Results' }).locator('b')).toHaveCount(0)
})

test('the header button opens it; Escape returns focus to the button', async ({ page }) => {
  await page.goto('/')
  const button = page.locator('#quick-switcher-button')
  await button.click()
  await expect(input(page)).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(input(page)).toHaveCount(0)
  await expect(button).toBeFocused()
})

test.describe('375px', () => {
  test.use({ viewport: { width: 375, height: 760 } })

  test('icon button opens a usable switcher', async ({ page }) => {
    await page.goto('/')
    await page.locator('#quick-switcher-button').click()
    await expect(input(page)).toBeInViewport()
    await input(page).fill('saul')
    await expect(options(page).first()).toBeInViewport()
    const box = await stableBox(page.getByRole('dialog'))
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(375)
  })
})
