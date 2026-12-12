import type { Page } from '@playwright/test'
import {
  test,
  expect,
  CSV_GLOB,
  quickSwitcherInput,
  content,
  header,
  holdRoute,
  isMarkedNode,
  markNode,
  scrollContent,
  seedSettings,
  selectedTheme,
  sidebarItem,
} from './fixtures'
import { SHOWS_SEARCH_ID } from '../src/utils/searchFocus'

// Global keyboard shortcuts (useHotkeys via GlobalShortcuts). Timing / modifier / IME rules are
// unit-tested in useHotkeys.test.ts; this covers the wiring in the real app.

const search = (page: Page) => page.locator(`#${SHOWS_SEARCH_ID}`)

async function open(page: Page, path: string, ready: (page: Page) => Promise<void>) {
  await page.goto(path)
  await ready(page)
}
const dashboardReady = (page: Page) => expect(page.getByText('Highlights')).toBeVisible()

test('g s / g t / g d navigate between pages', async ({ page }) => {
  await open(page, '/', dashboardReady)
  await page.keyboard.press('g')
  await page.keyboard.press('s')
  await expect(page).toHaveURL(/\/shows$/)
  await expect(header(page, 'Shows')).toBeVisible()

  await page.keyboard.press('g')
  await page.keyboard.press('t')
  await expect(page).toHaveURL(/\/stats$/)
  await expect(page.getByRole('tab', { name: 'Overview' })).toBeVisible()

  await page.keyboard.press('g')
  await page.keyboard.press('d')
  await expect(page).toHaveURL(/\/$/)
  await dashboardReady(page)
})

test('g t works from Show Detail', async ({ page }) => {
  await open(page, '/shows/1', (p) =>
    expect(p.locator('.ant-layout-content h3').first()).toHaveText('Alpha')
  )
  await page.keyboard.press('g')
  await page.keyboard.press('t')
  await expect(page).toHaveURL(/\/stats$/)
})

test('/ from Dashboard opens Shows with the search focused and no "/" typed', async ({ page }) => {
  await open(page, '/', dashboardReady)
  await page.keyboard.press('/')
  await expect(page).toHaveURL(/\/shows$/)
  await expect(search(page)).toBeFocused()
  await expect(search(page)).toHaveValue('')
  // The request is one-shot and nothing is left in history: a reload doesn't refocus
  await page.reload()
  await expect(search(page)).toBeVisible()
  await expect(search(page)).not.toBeFocused()
})

test('/ on Shows focuses the search field', async ({ page }) => {
  await open(page, '/shows', (p) => expect(search(p)).toBeVisible())
  await page.keyboard.press('/')
  await expect(search(page)).toBeFocused()
  await expect(search(page)).toHaveValue('')
})

test('typing in the search field never triggers shortcuts', async ({ page }) => {
  await open(page, '/shows', (p) => expect(search(p)).toBeVisible())
  const before = await selectedTheme(page).textContent()
  await search(page).click()
  await page.keyboard.type('gst?/')
  await expect(search(page)).toHaveValue('gst?/')
  // Still on Shows: only the search param changed (no g s / g t navigation)
  await expect(page).toHaveURL(/\/shows\?q=gst%3F%2F$/)
  await expect(selectedTheme(page)).toHaveText(before ?? '')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('t switches to the next theme option and the choice is saved', async ({ page }) => {
  await seedSettings(page, { themeName: 'Default Dark' })
  await page.reload()
  await dashboardReady(page)
  await expect(selectedTheme(page)).toHaveText('Default Dark')

  await page.keyboard.press('t')
  await expect(selectedTheme(page)).toHaveText('Default Light')
  await page.reload()
  await expect(selectedTheme(page)).toHaveText('Default Light')
})

test('? opens the cheat sheet; Escape closes it and restores focus; shortcuts are off meanwhile', async ({
  page,
}) => {
  await open(page, '/', dashboardReady)
  const collapse = page.getByRole('button', { name: 'Collapse sidebar' })
  await collapse.focus()

  await page.keyboard.press('?')
  const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('Go to Statistics')
  await expect(dialog).toContainText('Next theme')
  // The quick switcher chord, with this platform's modifier
  await expect(dialog).toContainText(/Ctrl K|⌘ K/)
  // antd moves focus into the dialog once its open animation ends; Escape is handled there
  await expect.poll(() => dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true)

  await page.keyboard.press('g')
  await page.keyboard.press('s')
  await expect(page).toHaveURL(/\/$/)

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(collapse).toBeFocused()
})

test('Escape right after ? closes the cheat sheet, mid open animation, and restores focus', async ({
  page,
}) => {
  await open(page, '/', dashboardReady)
  const collapse = page.getByRole('button', { name: 'Collapse sidebar' })
  await collapse.focus()

  // No wait for the animation: the sheet takes focus as it opens
  await page.keyboard.press('?')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeHidden()
  await expect(collapse).toBeFocused()
})

test('/ on Shows while its data is still loading focuses the search once it appears', async ({
  page,
}) => {
  const release = await holdRoute(page, CSV_GLOB)
  await page.goto('/shows')
  await expect(header(page, 'Shows')).toBeVisible()
  await expect(search(page)).toHaveCount(0)
  await page.keyboard.press('/')
  release()
  await expect(search(page)).toBeFocused()
  await expect(search(page)).toHaveValue('')
})

test("a / request for a Shows visit that never happened doesn't focus a later one", async ({
  page,
}) => {
  // Held from the first load: otherwise idle prefetch may already have Shows' code, `/` lands on
  // Shows at once and `g t` is typed into the focused search field
  const release = await holdRoute(page, '**/src/pages/ShowsPage.tsx*')
  await open(page, '/', dashboardReady)
  await page.keyboard.press('/')
  // Change of mind before Shows' code arrives: Statistics wins
  await page.keyboard.press('g')
  await page.keyboard.press('t')
  release()
  await expect(page).toHaveURL(/\/stats$/)
  await expect(page.getByRole('tab', { name: 'Overview' })).toBeVisible()

  await sidebarItem(page, 'Shows').click()
  await expect(search(page)).toBeVisible()
  await expect(search(page)).not.toBeFocused()
})

test.describe('[ / ] on Show Detail (watch order)', () => {
  const title = (page: Page) => page.locator('.ant-layout-content h3').first()
  const detailReady = (name: string) => (p: Page) => expect(title(p)).toHaveText(name)

  test('] opens the next show: same page instance, scrolled to top; [ steps back', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 400 })
    await open(page, '/shows/1', detailReady('Alpha'))
    await markNode(title(page))
    await scrollContent(page, 2000)
    await page.keyboard.press(']')
    await expect(title(page)).toHaveText('Unknowny')
    await expect(page).toHaveURL(/\/shows\/2$/)
    expect(await isMarkedNode(title(page))).toBe(true)
    await expect.poll(() => content(page).evaluate((el) => el.scrollTop)).toBe(0)
    await page.keyboard.press('[')
    await expect(title(page)).toHaveText('Alpha')
  })

  test('[ on the first show does nothing', async ({ page }) => {
    await open(page, '/shows/1', detailReady('Alpha'))
    await page.keyboard.press('[')
    await page.waitForTimeout(300)
    await expect(page).toHaveURL(/\/shows\/1$/)
  })

  test('] on Shows does nothing', async ({ page }) => {
    await open(page, '/shows', (p) => expect(search(p)).toBeVisible())
    await page.keyboard.press(']')
    await page.waitForTimeout(300)
    await expect(page).toHaveURL(/\/shows$/)
  })

  test('] typed in a focused field does nothing', async ({ page }) => {
    await open(page, '/shows/1', detailReady('Alpha'))
    await page.locator('#theme-select').focus()
    await page.keyboard.press(']')
    await page.waitForTimeout(300)
    await expect(page).toHaveURL(/\/shows\/1$/)
  })

  test('cheat sheet lists the Show Detail group; ] is off while it is open', async ({ page }) => {
    await open(page, '/shows/1', detailReady('Alpha'))
    await page.keyboard.press('?')
    const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' })
    await expect(dialog).toBeVisible()
    const group = dialog.getByRole('region', { name: 'Show Detail page' })
    await expect(group).toContainText('Show watched before')
    await expect(group).toContainText('Show watched after')
    for (const label of ['Toggle favorite', 'Rate 1 star', 'Rate 5 stars', 'Focus notes'])
      await expect(group).toContainText(label)
    await expect(group).not.toContainText(/dropped/i) // no Dropped key, by design
    await expect(dialog.getByRole('region', { name: 'Everywhere' })).not.toContainText(
      'Show watched after'
    )
    await expect.poll(() => dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true)
    await page.keyboard.press(']')
    await page.waitForTimeout(300)
    await expect(page).toHaveURL(/\/shows\/1$/)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await page.keyboard.press(']')
    await expect(title(page)).toHaveText('Unknowny')
  })
})

test.describe('Ctrl/⌘ K quick switcher', () => {
  const switcher = quickSwitcherInput

  test('opens from the Dashboard with focus in its field; g s is inert while open; Escape returns focus', async ({
    page,
  }) => {
    await open(page, '/', dashboardReady)
    const collapse = page.getByRole('button', { name: 'Collapse sidebar' })
    await collapse.focus()
    await page.keyboard.press('ControlOrMeta+k')
    await expect(switcher(page)).toBeFocused()
    await page.keyboard.press('Escape') // close, then reopen to try g s from outside the field
    await expect(collapse).toBeFocused()

    await page.keyboard.press('ControlOrMeta+k')
    await expect(switcher(page)).toBeFocused()
    // Out of the field (a typing target would ignore g s anyway): only the suspension can stop it
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
    await page.keyboard.press('g')
    await page.keyboard.press('s')
    await expect(page).toHaveURL(/\/$/)
    // antd handles Escape inside the dialog — back into the field first
    await switcher(page).focus()
    await page.keyboard.press('Escape')
    await expect(switcher(page)).toHaveCount(0)
  })

  test('works from inside the Shows search field', async ({ page }) => {
    await open(page, '/shows', (p) => expect(search(p)).toBeVisible())
    await search(page).click()
    await page.keyboard.type('al')
    await page.keyboard.press('ControlOrMeta+k')
    await expect(switcher(page)).toBeFocused()
    // Nothing extra typed into the Shows field
    await page.keyboard.press('Escape')
    await expect(search(page)).toHaveValue('al')
  })
})
